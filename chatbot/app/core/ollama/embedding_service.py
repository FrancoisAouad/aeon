"""
Ollama Embedding Service
========================
Generates semantic vector embeddings via the local Ollama REST API.

Performance design
------------------
* **Shared client** an ``httpx.AsyncClient`` is injected so every request
  reuses the same TCP connection pool instead of opening a new socket.
* **Async-safe LRU cache** identical texts are served from an in-process
  cache (keyed by SHA-256 hash).  A concurrent request for the same key is
  coalesced via ``asyncio.Future`` so Ollama is only called once per unique text.
* **Batch parallelism** ``generate_embeddings_batch`` fans out with
  ``asyncio.gather`` so N texts don't wait serially.
"""

from __future__ import annotations

import asyncio
import hashlib
import logging
from collections import OrderedDict
from typing import Awaitable, Callable, Final, List

import httpx

logger = logging.getLogger("app.core.ollama.embedding_service")

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

DEFAULT_MODEL: Final[str] = "nomic-embed-text"
VECTOR_DIM: Final[int] = 768


# ---------------------------------------------------------------------------
# Async-safe LRU cache
# ---------------------------------------------------------------------------


class _AsyncLRUCache:
    """
    Coroutine-safe LRU cache with in-flight request coalescing.

    If two coroutines request the same key simultaneously only one upstream
    call is made; the second waits for the first future to resolve.
    """

    def __init__(self, maxsize: int = 512) -> None:
        self._maxsize = maxsize
        self._store: OrderedDict[str, List[float]] = OrderedDict()
        self._in_flight: dict[str, asyncio.Future[List[float]]] = {}
        self._lock = asyncio.Lock()

    async def get_or_fetch(
        self,
        key: str,
        fetcher: Callable[[], Awaitable[List[float]]],
    ) -> List[float]:
        # ── fast path ──────────────────────────────────────────────────
        async with self._lock:
            if key in self._store:
                self._store.move_to_end(key)
                return list(self._store[key])

            if key in self._in_flight:
                pending = self._in_flight[key]
        # Release the lock before awaiting so other coroutines aren't blocked
        if key in self._in_flight:                  # type: ignore[possibly-undefined]
            return list(await asyncio.shield(pending))  # type: ignore[possibly-undefined]

        # ── slow path – first caller fetches ───────────────────────────
        loop = asyncio.get_running_loop()
        future: asyncio.Future[List[float]] = loop.create_future()

        async with self._lock:
            self._in_flight[key] = future

        try:
            vector = await fetcher()
            async with self._lock:
                self._store[key] = vector
                self._store.move_to_end(key)
                if len(self._store) > self._maxsize:
                    self._store.popitem(last=False)
            future.set_result(vector)
            return list(vector)
        except Exception as exc:
            future.set_exception(exc)
            raise
        finally:
            async with self._lock:
                self._in_flight.pop(key, None)

    def clear(self) -> None:
        self._store.clear()

    @property
    def size(self) -> int:
        return len(self._store)


# ---------------------------------------------------------------------------
# Service
# ---------------------------------------------------------------------------


class OllamaEmbeddingService:
    """
    Generates text embeddings using a locally running Ollama instance.

    Designed for dependency injection: receives a **shared**
    ``httpx.AsyncClient`` (``base_url`` already set to the Ollama host) so
    all routes reuse the same connection pool.

    Example
    -------
    .. code-block:: python

        client = httpx.AsyncClient(base_url="http://ollama:11434", timeout=120)
        svc = OllamaEmbeddingService(client, model_name="nomic-embed-text")
        vector = await svc.generate_embedding("Hello world")
    """

    def __init__(
        self,
        client: httpx.AsyncClient,
        model_name: str = DEFAULT_MODEL,
        cache_size: int = 512,
    ) -> None:
        self._client = client
        self.model_name = model_name
        self._cache = _AsyncLRUCache(maxsize=cache_size)

        logger.info(
            "OllamaEmbeddingService ready  model=%s  cache_size=%d",
            model_name,
            cache_size,
        )

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    async def generate_embedding(self, text: str) -> List[float]:
        """
        Returns a ``VECTOR_DIM``-dimensional embedding for *text*.

        Blank input short-circuits immediately with a zero vector without
        touching the network or the cache.
        """
        normalized = (text or "").strip()
        if not normalized:
            logger.warning("Empty text supplied — returning zero vector.")
            return [0.0] * VECTOR_DIM

        cache_key = hashlib.sha256(normalized.encode()).hexdigest()
        return await self._cache.get_or_fetch(
            cache_key, lambda: self._fetch_from_ollama(normalized)
        )

    async def generate_embeddings_batch(self, texts: List[str]) -> List[List[float]]:
        """
        Generates embeddings for all texts in parallel.

        Cache hits resolve immediately; only misses incur I/O.
        Failed slots are replaced with zero vectors so the batch always
        returns the same number of items as the input.
        """
        if not texts:
            return []

        logger.info("Batch embedding requested  count=%d", len(texts))

        async def _safe(text: str) -> List[float]:
            try:
                return await self.generate_embedding(text)
            except Exception as exc:
                logger.error(
                    "Embedding failed for text '%.30s…': %s", text, exc
                )
                return [0.0] * VECTOR_DIM

        results: List[List[float]] = await asyncio.gather(*(_safe(t) for t in texts))
        logger.info("Batch embedding complete  count=%d", len(results))
        return results

    async def health_check(self) -> bool:
        """Returns *True* if Ollama is reachable and the model is loaded."""
        try:
            response = await self._client.get("/api/tags")
            response.raise_for_status()
            loaded = [m.get("name", "") for m in response.json().get("models", [])]
            ok = self.model_name in loaded
            if ok:
                logger.info("Health check passed  model=%s", self.model_name)
            else:
                logger.warning(
                    "Model '%s' not found. Available: %s", self.model_name, loaded
                )
            return ok
        except Exception as exc:
            logger.error("Health check failed: %s", exc)
            return False

    # ------------------------------------------------------------------
    # Internals
    # ------------------------------------------------------------------

    async def _fetch_from_ollama(self, text: str) -> List[float]:
        """Issues /api/embeddings and returns the raw vector."""
        try:
            response = await self._client.post(
                "/api/embeddings",
                json={"model": self.model_name, "prompt": text},
            )
            response.raise_for_status()

            data = response.json()
            if "embedding" not in data:
                raise ValueError(f"Unexpected Ollama response shape: {data!r}")

            vector: List[float] = data["embedding"]
            logger.debug("Embedding received  dim=%d", len(vector))
            return vector

        except httpx.HTTPStatusError as exc:
            logger.error(
                "Ollama HTTP %d: %s",
                exc.response.status_code,
                exc.response.text,
                exc_info=True,
            )
            raise
        except httpx.RequestError as exc:
            logger.error("Ollama connection error: %s", exc, exc_info=True)
            raise