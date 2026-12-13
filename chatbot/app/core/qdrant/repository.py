"""
Qdrant Vector Repository
========================
Abstracts all Qdrant operations behind a clean async interface. Qdrant is
the *only* persistence layer for RAG data — no Postgres involved.

Multi-tenancy
-------------
Each tenant gets two dedicated collections, provisioned lazily on first use
via :meth:`ensure_tenant_collections`:

* ``chatbot_input_{tenant_id}``   — the tenant's knowledge base (documents
  to search against). Written by :meth:`upsert_vector`/``_batch``, read by
  :meth:`search_similar`.
* ``chatbot_history_{tenant_id}`` — reserved for conversation history
  embeddings. Provisioned alongside the input collection so it's ready to
  use once history storage is implemented.

Changes from the original
--------------------------
* ``recreate_collection`` (deprecated) replaced with the idempotent
  ``create_collection`` + existence check pattern.
* ``search_similar`` now accepts an optional ``score_threshold`` so low-
  quality results are filtered at the DB level rather than in Python.
* ``upsert_vectors_batch`` added for bulk indexing (one round-trip instead
  of N).
* Every public method surfaces a typed return so callers never deal with raw
  Qdrant SDK models.
"""

from __future__ import annotations

import logging
from typing import List, Optional

from qdrant_client import AsyncQdrantClient
from qdrant_client.models import (
    Distance,
    PointStruct,
    SearchParams,
    VectorParams,
)

from app.core.rag.schema import VectorSearchResult

logger = logging.getLogger("app.repository.qdrant")


# ---------------------------------------------------------------------------
# Repository
# ---------------------------------------------------------------------------


class QdrantRepository:
    """
    Repository for vector database operations.

    Keeps all Qdrant-specific SDK details isolated from the service layer so
    switching the vector backend only requires changing this class. Every
    read/write method takes an explicit ``collection_name`` — the repository
    itself holds no tenant state.
    """

    VECTOR_DIM: int = 768

    INPUT_COLLECTION_PREFIX: str = "chatbot_input_"
    HISTORY_COLLECTION_PREFIX: str = "chatbot_history_"

    def __init__(self, client: AsyncQdrantClient) -> None:
        self._client = client

    # ------------------------------------------------------------------
    # Collection naming
    # ------------------------------------------------------------------

    @classmethod
    def input_collection_name(cls, tenant_id: str) -> str:
        """The knowledge-base collection a tenant's documents are indexed into."""
        return f"{cls.INPUT_COLLECTION_PREFIX}{tenant_id}"

    @classmethod
    def history_collection_name(cls, tenant_id: str) -> str:
        """The conversation-history collection reserved for a tenant."""
        return f"{cls.HISTORY_COLLECTION_PREFIX}{tenant_id}"

    # ------------------------------------------------------------------
    # Infrastructure / lifecycle
    # ------------------------------------------------------------------

    async def verify_connection(self) -> None:
        """
        Confirms Qdrant is reachable at startup.

        Tenant collections aren't known ahead of time, so nothing is
        created here — they're provisioned lazily per tenant via
        :meth:`ensure_tenant_collections`.
        """
        try:
            await self._client.get_collections()
            logger.info("Qdrant connection verified.")
        except Exception as exc:
            logger.error("Qdrant connectivity check failed: %s", exc, exc_info=True)
            raise

    async def ensure_collection(self, collection_name: str) -> None:
        """
        Ensures *collection_name* exists, creating it if necessary.

        Safe to call multiple times (idempotent).
        """
        try:
            exists = await self._client.collection_exists(collection_name)

            if not exists:
                logger.info("Collection '%s' not found — creating.", collection_name)
                await self._client.create_collection(
                    collection_name=collection_name,
                    vectors_config=VectorParams(
                        size=self.VECTOR_DIM,
                        distance=Distance.COSINE,
                    ),
                )
                logger.info("Collection '%s' created.", collection_name)
            else:
                logger.debug("Collection '%s' verified.", collection_name)

        except Exception as exc:
            logger.error(
                "Qdrant collection ensure failed for '%s': %s",
                collection_name,
                exc,
                exc_info=True,
            )
            raise

    async def ensure_tenant_collections(self, tenant_id: str) -> None:
        """
        Ensures both the input and history collections exist for *tenant_id*.

        Called at the start of every tenant-scoped RAG operation so a new
        tenant's first request works without any manual provisioning step.
        """
        await self.ensure_collection(self.input_collection_name(tenant_id))
        await self.ensure_collection(self.history_collection_name(tenant_id))

    # ------------------------------------------------------------------
    # Write operations
    # ------------------------------------------------------------------

    async def upsert_vector(
        self,
        collection_name: str,
        object_id: int,
        vector: List[float],
        payload: dict,
    ) -> None:
        """Persists a single embedding point into *collection_name*."""
        await self._client.upsert(
            collection_name=collection_name,
            points=[PointStruct(id=object_id, vector=vector, payload=payload)],
            wait=True,
        )
        logger.debug("Upserted vector  collection=%s  id=%d", collection_name, object_id)

    async def upsert_vectors_batch(
        self,
        collection_name: str,
        points: List[tuple[int, List[float], dict]],
    ) -> None:
        """
        Persists multiple embedding points into *collection_name* in a single
        round-trip.

        Args:
            collection_name: Target collection.
            points:          Iterable of ``(object_id, vector, payload)`` tuples.
        """
        if not points:
            return

        structs = [
            PointStruct(id=oid, vector=vec, payload=pl)
            for oid, vec, pl in points
        ]
        await self._client.upsert(
            collection_name=collection_name,
            points=structs,
            wait=True,
        )
        logger.info("Batch upserted  collection=%s  count=%d", collection_name, len(structs))

    # ------------------------------------------------------------------
    # Read operations
    # ------------------------------------------------------------------

    async def search_similar(
        self,
        collection_name: str,
        query_vector: List[float],
        limit: int = 5,
        score_threshold: Optional[float] = None,
    ) -> List[VectorSearchResult]:
        """
        Finds the nearest neighbours for *query_vector* within *collection_name*.

        Args:
            collection_name: Collection to search (typically a tenant's
                              input collection).
            query_vector:    The embedded query.
            limit:           Maximum number of results.
            score_threshold: Drop results below this cosine similarity.
                             Pass *None* to disable (returns all up to *limit*).

        Returns:
            Ordered list of :class:`VectorSearchResult` (highest score first).
        """
        try:
            response = await self._client.query_points(
                collection_name=collection_name,
                query=query_vector,
                limit=limit,
                score_threshold=score_threshold,
                with_vectors=False,
                with_payload=True,
                search_params=SearchParams(exact=False),
            )
            results = [
                VectorSearchResult(
                    id=int(p.id),
                    score=p.score,
                    title=(p.payload or {}).get("title", "Untitled"),
                    content=(p.payload or {}).get("content", ""),
                )
                for p in response.points
            ]
            logger.debug(
                "Vector search complete  collection=%s  hits=%d  top_score=%.4f",
                collection_name,
                len(results),
                results[0].score if results else 0.0,
            )
            return results

        except Exception as exc:
            logger.error("Vector search failed: %s", exc, exc_info=True)
            raise

    # ------------------------------------------------------------------
    # Utility
    # ------------------------------------------------------------------

    async def delete_collection(self, collection_name: str) -> None:
        """Drops *collection_name* (destructive)."""
        logger.warning("Deleting collection '%s'.", collection_name)
        await self._client.delete_collection(collection_name=collection_name)
        logger.info("Collection '%s' deleted.", collection_name)
