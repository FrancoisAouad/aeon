"""
RAG Service
===========
Orchestrates the full Retrieval-Augmented Generation pipeline:
  Embed → Vector search (Qdrant, payload included) → Generate.

Qdrant is the only persistence layer this service touches — document
content lives in each point's payload alongside its embedding, so there is
no separate database fetch step.

Multi-tenancy
-------------
Every method takes a ``tenant_id`` (from the caller's verified JWT, see
``app.core.dependencies.get_current_tenant``) and operates against that
tenant's own Qdrant collections. Collections are provisioned lazily on
first use via :meth:`QdrantRepository.ensure_tenant_collections` — no
manual setup step required for a new tenant.
"""

from __future__ import annotations

import json
import logging
from typing import AsyncIterator, List, Optional

import httpx

from app.core.logging_config import inject_with_metrics, log_execution_time
from app.core.ollama.embedding_service import OllamaEmbeddingService
from app.core.qdrant.repository import QdrantRepository
from app.core.rag.schema import RAGResponse, SourceDocumentDTO, VectorSearchResult

logger = logging.getLogger("app.services.rag")


# ---------------------------------------------------------------------------
# Small-model performance knobs
# ---------------------------------------------------------------------------

# Absolute character budget for the context block injected into the prompt.
# ~2 chars per token → 1 500 chars ≈ 750 tokens, leaving room for the
# question and system prompt inside tinyllama's 2 048-token window.
MAX_CONTEXT_CHARS: int = 1_500

# Maximum tokens the model may generate.  Setting this prevents the model
# from looping or over-generating when running on CPU.
MAX_NEW_TOKENS: int = 256

# How many CPU threads Ollama should use.  Set to the number of physical
# cores on your laptop (e.g. 8 for an Intel i7).  0 = Ollama default.
OLLAMA_NUM_THREADS: int = 0


# ---------------------------------------------------------------------------
# Service
# ---------------------------------------------------------------------------


class RAGService:
    """
    Core RAG service.

    Inject via FastAPI's dependency system so the shared ``httpx.AsyncClient``
    is managed at the application level.
    """

    # System prompt kept deliberately short for small-context models.
    _SYSTEM_PROMPT = (
        "You are Aeon, a precise AI assistant. "
        "Answer ONLY from the provided context. "
        "If the context lacks the answer, say: "
        "'I do not have that information in my knowledge base.'"
    )

    @inject_with_metrics("rag_service_initialization")
    def __init__(
        self,
        qdrant_repository: QdrantRepository,
        embedding_service: OllamaEmbeddingService,
        ollama_client: httpx.AsyncClient,
        chat_model: str = "tinyllama",
    ) -> None:
        self._qdrant = qdrant_repository
        self._embedder = embedding_service
        self._ollama = ollama_client
        self._chat_model = chat_model

        logger.debug(
            "RAGService initialised  model=%s  max_ctx=%d  max_tokens=%d",
            chat_model,
            MAX_CONTEXT_CHARS,
            MAX_NEW_TOKENS,
        )

    # ------------------------------------------------------------------
    # 1. Vector search
    # ------------------------------------------------------------------

    @log_execution_time(logger)
    @inject_with_metrics("rag_search_duration")
    async def find_related_objects(
        self,
        tenant_id: str,
        query_text: str,
        limit: int = 5,
        score_threshold: Optional[float] = 0.5,
    ) -> List[VectorSearchResult]:
        """
        Embeds *query_text* and returns the nearest neighbours from the
        tenant's Qdrant input collection.

        Args:
            tenant_id:       Caller's tenant (from the verified JWT).
            query_text:      Natural-language query.
            limit:           Maximum results.
            score_threshold: Cosine-similarity floor (filters noise).
        """
        await self._qdrant.ensure_tenant_collections(tenant_id)

        logger.info("Embedding query '%.40s…'", query_text)
        query_vector = await self._embedder.generate_embedding(query_text)

        results = await self._qdrant.search_similar(
            collection_name=self._qdrant.input_collection_name(tenant_id),
            query_vector=query_vector,
            limit=limit,
            score_threshold=score_threshold,
        )

        if not results:
            logger.warning("Qdrant returned no results above threshold.")
        else:
            logger.info(
                "Vector search done  hits=%d  top_score=%.4f",
                len(results),
                results[0].score,
            )
        return results

    # ------------------------------------------------------------------
    # 2. Complete pipeline – blocking response
    # ------------------------------------------------------------------

    @log_execution_time(logger)
    @inject_with_metrics("rag_full_pipeline_duration")
    async def ask(
        self,
        tenant_id: str,
        query_text: str,
        top_k: int = 5,
        include_sources: bool = True,
    ) -> RAGResponse:
        """
        Full RAG pipeline: Search → Generate.

        Returns a :class:`RAGResponse` once the model finishes generating.
        For a streaming variant that yields tokens incrementally, use
        :meth:`ask_stream`.
        """
        logger.info("RAG pipeline start  query='%.50s…'", query_text)

        search_results = await self.find_related_objects(tenant_id, query_text, limit=top_k)
        if not search_results:
            return RAGResponse(
                answer=(
                    "I don't have enough information in my knowledge base "
                    "to answer that question."
                ),
                query=query_text,
            )

        context = _build_context(search_results, budget=MAX_CONTEXT_CHARS)
        answer = await self._generate(query_text, context, stream=False)

        response = RAGResponse(answer=answer, query=query_text)
        if include_sources:
            response.sources = [
                {
                    "id": r.id,
                    "title": r.title,
                    "score": r.score,
                    "preview": r.content[:200] + ("…" if len(r.content) > 200 else ""),
                }
                for r in search_results
            ]

        logger.info("RAG pipeline complete")
        return response

    # ------------------------------------------------------------------
    # 3. Complete pipeline – streaming response
    # ------------------------------------------------------------------

    async def ask_stream(
        self,
        tenant_id: str,
        query_text: str,
        top_k: int = 5,
    ) -> AsyncIterator[str]:
        """
        Streaming variant of :meth:`ask`.

        Yields answer tokens as they arrive from Ollama so the client can
        begin rendering immediately.  This is the recommended entry-point
        when response latency matters (i.e. almost always).

        Usage (FastAPI StreamingResponse)::

            from fastapi.responses import StreamingResponse

            @router.get("/ask")
            async def ask(q: str):
                return StreamingResponse(
                    rag_service.ask_stream(tenant.tenant_id, q),
                    media_type="text/plain",
                )
        """
        logger.info("RAG stream start  query='%.50s…'", query_text)

        search_results = await self.find_related_objects(tenant_id, query_text, limit=top_k)
        if not search_results:
            yield (
                "I don't have enough information in my knowledge base "
                "to answer that question."
            )
            return

        context = _build_context(search_results, budget=MAX_CONTEXT_CHARS)

        async for token in self._generate_stream(query_text, context):
            yield token

    # ------------------------------------------------------------------
    # 4. Indexing
    # ------------------------------------------------------------------

    @log_execution_time(logger)
    async def index_document(self, tenant_id: str, document: SourceDocumentDTO) -> None:
        """Generates an embedding for *document* and upserts it into the tenant's input collection."""
        await self._qdrant.ensure_tenant_collections(tenant_id)

        logger.info("Indexing document  id=%d  title='%s'", document.id, document.title)
        vector = await self._embedder.generate_embedding(document.content)
        await self._qdrant.upsert_vector(
            collection_name=self._qdrant.input_collection_name(tenant_id),
            object_id=document.id,
            vector=vector,
            payload={
                "object_id": document.id,
                "title": document.title,
                "content": document.content,
                "is_indexed": True,
            },
        )
        logger.info("Document %d indexed.", document.id)

    @log_execution_time(logger)
    async def index_documents_batch(
        self, tenant_id: str, documents: List[SourceDocumentDTO]
    ) -> None:
        """
        Indexes multiple documents into the tenant's input collection efficiently.

        Embeddings are generated in parallel; the resulting vectors are
        upserted in a single Qdrant round-trip.
        """
        if not documents:
            return

        await self._qdrant.ensure_tenant_collections(tenant_id)

        logger.info("Batch indexing  count=%d", len(documents))

        vectors = await self._embedder.generate_embeddings_batch(
            [doc.content for doc in documents]
        )
        points = [
            (
                doc.id,
                vec,
                {
                    "object_id": doc.id,
                    "title": doc.title,
                    "content": doc.content,
                    "is_indexed": True,
                },
            )
            for doc, vec in zip(documents, vectors)
        ]
        await self._qdrant.upsert_vectors_batch(
            collection_name=self._qdrant.input_collection_name(tenant_id),
            points=points,
        )
        logger.info("Batch indexing complete  count=%d", len(documents))

    # ------------------------------------------------------------------
    # 5. Utility
    # ------------------------------------------------------------------

    async def health_check(self) -> bool:
        """Returns True if the embedding backend is reachable and ready."""
        return await self._embedder.health_check()

    @log_execution_time(logger)
    async def cleanup_vector_index(self, tenant_id: str) -> None:
        """Drops and removes the tenant's input collection (destructive)."""
        logger.warning("Initiating Qdrant collection cleanup  tenant=%s", tenant_id)
        await self._qdrant.delete_collection(self._qdrant.input_collection_name(tenant_id))
        logger.info("Qdrant collection removed.")

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    async def _generate(self, query: str, context: str, *, stream: bool) -> str:
        """Calls Ollama /api/chat in non-streaming mode and returns the full answer."""
        payload = self._build_payload(query, context, stream=False)
        try:
            response = await self._ollama.post("/api/chat", json=payload)
            response.raise_for_status()
            content: str = response.json().get("message", {}).get("content", "")
            if not content:
                logger.error("Ollama returned an empty message.")
                return "I encountered an error generating the answer."
            return content.strip()
        except Exception as exc:
            logger.error("Generation failed: %s", exc, exc_info=True)
            return "An unexpected error occurred while generating the answer."

    async def _generate_stream(
        self, query: str, context: str
    ) -> AsyncIterator[str]:
        """Calls Ollama /api/chat in streaming mode and yields tokens."""
        payload = self._build_payload(query, context, stream=True)
        try:
            async with self._ollama.stream("POST", "/api/chat", json=payload) as resp:
                resp.raise_for_status()
                async for line in resp.aiter_lines():
                    if not line:
                        continue
                    try:
                        chunk = json.loads(line)
                        token = chunk.get("message", {}).get("content", "")
                        if token:
                            yield token
                        if chunk.get("done"):
                            break
                    except json.JSONDecodeError:
                        logger.debug("Non-JSON stream line: %s", line)
        except Exception as exc:
            logger.error("Streaming generation failed: %s", exc, exc_info=True)
            yield "\n[Error: generation interrupted]"

    def _build_payload(self, query: str, context: str, *, stream: bool) -> dict:
        """Constructs the Ollama /api/chat request body."""
        user_message = (
            f"Context:\n{context}\n\n"
            f"Question: {query}\n\n"
            "Answer (based solely on the context above):"
        )
        payload: dict = {
            "model": self._chat_model,
            "messages": [
                {"role": "system", "content": self._SYSTEM_PROMPT},
                {"role": "user", "content": user_message},
            ],
            "stream": stream,
            "options": {
                # Keep low for factual / grounded answers
                "temperature": 0.2,
                "top_k": 20,
                "top_p": 0.8,
                # Hard cap on output tokens — prevents the model from stalling
                "num_predict": MAX_NEW_TOKENS,
                # Pin to all available CPU threads (0 = Ollama default)
                **({"num_thread": OLLAMA_NUM_THREADS} if OLLAMA_NUM_THREADS else {}),
            },
        }
        return payload


# ---------------------------------------------------------------------------
# Module-level helpers
# ---------------------------------------------------------------------------


def _build_context(results: List[VectorSearchResult], budget: int) -> str:
    """
    Concatenates search-result snippets into a single context string.

    Iterates results in relevance order (as returned by the vector search)
    and stops adding content once *budget* characters is exhausted.  This
    prevents over-stuffing small-context models such as tinyllama.
    """
    parts: List[str] = []
    used = 0

    for i, result in enumerate(results, start=1):
        remaining = budget - used
        if remaining <= 0:
            break

        snippet = result.content[:remaining]
        block = f"[{i}] {result.title}\n{snippet}"
        parts.append(block)
        used += len(block)

    return "\n\n".join(parts)
