"""
RAG Service
===========
Orchestrates the full Retrieval-Augmented Generation pipeline:
  Embed → Vector search → DB fetch → Generate.
"""

from __future__ import annotations

import asyncio
import json
import logging
from typing import Any, AsyncIterator, Dict, List, Optional, Tuple

import httpx
from pydantic import BaseModel
from sqlalchemy import Row, text

from app.core.configs.logging_config import inject_with_metrics, log_execution_time
from app.modules.ollama.ollama_embedding import OllamaEmbeddingService
from app.modules.rag.qdrant_repository import QdrantRepository, VectorSearchResult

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
# DTOs
# ---------------------------------------------------------------------------


class SourceDocumentDTO(BaseModel):
    """Represents a document retrieved from PostgreSQL."""

    id: int
    title: str
    content: str

    @classmethod
    def from_row(cls, row: Row) -> "SourceDocumentDTO":
        return cls(id=row[0], title=row[1], content=row[2])


class RAGResponse(BaseModel):
    """Structured response returned by :meth:`RAGService.ask`."""

    answer: str
    query: str
    sources: List[Dict[str, Any]] = []


# ---------------------------------------------------------------------------
# Service
# ---------------------------------------------------------------------------


class RAGService:
    """
    Core RAG service.

    Inject via FastAPI's dependency system so the shared ``httpx.AsyncClient``
    and DB session factory are managed at the application level.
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
        db_session: Any,
        ollama_client: httpx.AsyncClient,
        chat_model: str = "tinyllama",
    ) -> None:
        self._qdrant = qdrant_repository
        self._embedder = embedding_service
        self._db = db_session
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
        query_text: str,
        limit: int = 5,
        score_threshold: Optional[float] = 0.5,
    ) -> List[VectorSearchResult]:
        """
        Embeds *query_text* and returns the nearest neighbours from Qdrant.

        Args:
            query_text:      Natural-language query.
            limit:           Maximum results.
            score_threshold: Cosine-similarity floor (filters noise).
        """
        logger.info("Embedding query '%.40s…'", query_text)
        query_vector = await self._embedder.generate_embedding(query_text)

        results = await self._qdrant.search_similar(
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
        query_text: str,
        top_k: int = 5,
        include_sources: bool = True,
    ) -> RAGResponse:
        """
        Full RAG pipeline: Search → Retrieve → Generate.

        Returns a :class:`RAGResponse` once the model finishes generating.
        For a streaming variant that yields tokens incrementally, use
        :meth:`ask_stream`.
        """
        logger.info("RAG pipeline start  query='%.50s…'", query_text)

        search_results = await self.find_related_objects(query_text, limit=top_k)
        if not search_results:
            return RAGResponse(
                answer=(
                    "I don't have enough information in my knowledge base "
                    "to answer that question."
                ),
                query=query_text,
            )

        # Fetch documents from PostgreSQL
        doc_ids = [r.id for r in search_results]
        documents = await self._fetch_documents(doc_ids)

        if not documents:
            logger.error("DB fetch returned nothing for ids=%s", doc_ids)
            return RAGResponse(
                answer="I found relevant entries but couldn't load their content.",
                query=query_text,
            )

        context = _build_context(documents, budget=MAX_CONTEXT_CHARS)
        answer = await self._generate(query_text, context, stream=False)

        response = RAGResponse(answer=answer, query=query_text)
        if include_sources:
            score_map = {r.id: r.score for r in search_results}
            response.sources = [
                {
                    "id": doc.id,
                    "title": doc.title,
                    "score": score_map.get(doc.id, 0.0),
                    "preview": doc.content[:200]
                    + ("…" if len(doc.content) > 200 else ""),
                }
                for doc in documents
            ]

        logger.info("RAG pipeline complete")
        return response

    # ------------------------------------------------------------------
    # 3. Complete pipeline – streaming response
    # ------------------------------------------------------------------

    async def ask_stream(
        self,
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
                    rag_service.ask_stream(q),
                    media_type="text/plain",
                )
        """
        logger.info("RAG stream start  query='%.50s…'", query_text)

        search_results = await self.find_related_objects(query_text, limit=top_k)
        if not search_results:
            yield (
                "I don't have enough information in my knowledge base "
                "to answer that question."
            )
            return

        doc_ids = [r.id for r in search_results]
        documents = await self._fetch_documents(doc_ids)

        if not documents:
            yield "I found relevant entries but couldn't load their content."
            return

        context = _build_context(documents, budget=MAX_CONTEXT_CHARS)

        async for token in self._generate_stream(query_text, context):
            yield token

    # ------------------------------------------------------------------
    # 4. Indexing
    # ------------------------------------------------------------------

    @log_execution_time(logger)
    async def index_document(self, document: SourceDocumentDTO) -> None:
        """Generates an embedding for *document* and upserts it into Qdrant."""
        logger.info("Indexing document  id=%d  title='%s'", document.id, document.title)
        vector = await self._embedder.generate_embedding(document.content)
        await self._qdrant.upsert_vector(
            object_id=document.id,
            vector=vector,
            payload={
                "object_id": document.id,
                "title": document.title,
                "is_indexed": True,
            },
        )
        logger.info("Document %d indexed.", document.id)

    @log_execution_time(logger)
    async def index_documents_batch(self, documents: List[SourceDocumentDTO]) -> None:
        """
        Indexes multiple documents efficiently.

        Embeddings are generated in parallel; the resulting vectors are
        upserted in a single Qdrant round-trip.
        """
        if not documents:
            return

        logger.info("Batch indexing  count=%d", len(documents))

        vectors = await self._embedder.generate_embeddings_batch(
            [doc.content for doc in documents]
        )
        points = [
            (
                doc.id,
                vec,
                {"object_id": doc.id, "title": doc.title, "is_indexed": True},
            )
            for doc, vec in zip(documents, vectors)
        ]
        await self._qdrant.upsert_vectors_batch(points)
        logger.info("Batch indexing complete  count=%d", len(documents))

    # ------------------------------------------------------------------
    # 5. Utility
    # ------------------------------------------------------------------

    @log_execution_time(logger)
    async def cleanup_vector_index(self) -> None:
        """Drops and removes the Qdrant collection (destructive)."""
        logger.warning("Initiating Qdrant collection cleanup.")
        await self._qdrant.delete_collection()
        logger.info("Qdrant collection removed.")

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    async def _fetch_documents(
        self, doc_ids: List[int]
    ) -> List[SourceDocumentDTO]:
        """Fetches documents from PostgreSQL by primary key list."""
        if not doc_ids:
            return []

        async with self._db() as session:
            try:
                stmt = text(
                    "SELECT id, title, content"
                    "  FROM chatbot.documents"
                    " WHERE id = ANY(:ids)"
                )
                result = await session.execute(stmt, {"ids": doc_ids})
                rows = result.fetchall()
                docs = [SourceDocumentDTO.from_row(r) for r in rows]
                logger.debug("DB fetch  requested=%d  returned=%d", len(doc_ids), len(docs))
                return docs
            except Exception as exc:
                logger.error("DB fetch failed: %s", exc, exc_info=True)
                return []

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


def _build_context(documents: List[SourceDocumentDTO], budget: int) -> str:
    """
    Concatenates document snippets into a single context string.

    Iterates documents in relevance order (assumed to be the order they were
    returned by the vector search) and stops adding content once *budget*
    characters is exhausted.  This prevents over-stuffing small-context
    models such as tinyllama.
    """
    parts: List[str] = []
    used = 0

    for i, doc in enumerate(documents, start=1):
        remaining = budget - used
        if remaining <= 0:
            break

        snippet = doc.content[:remaining]
        block = f"[{i}] {doc.title}\n{snippet}"
        parts.append(block)
        used += len(block)

    return "\n\n".join(parts)