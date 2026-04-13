"""
Qdrant Vector Repository
========================
Abstracts all Qdrant operations behind a clean async interface.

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
from dataclasses import dataclass
from typing import List, Optional

from qdrant_client import AsyncQdrantClient
from qdrant_client.models import (
    Distance,
    PointStruct,
    SearchParams,
    VectorParams,
)

logger = logging.getLogger("app.repository.qdrant")


# ---------------------------------------------------------------------------
# Data transfer objects
# ---------------------------------------------------------------------------


@dataclass(frozen=True, slots=True)
class VectorSearchResult:
    """A single hit returned by :meth:`QdrantRepository.search_similar`."""

    id: int
    score: float


# ---------------------------------------------------------------------------
# Repository
# ---------------------------------------------------------------------------


class QdrantRepository:
    """
    Repository for vector database operations.

    Keeps all Qdrant-specific SDK details isolated from the service layer so
    switching the vector backend only requires changing this class.
    """

    COLLECTION_NAME: str = "aeon_vector_index"
    VECTOR_DIM: int = 768

    def __init__(self, client: AsyncQdrantClient) -> None:
        self._client = client

    # ------------------------------------------------------------------
    # Infrastructure / lifecycle
    # ------------------------------------------------------------------

    async def initialize(self) -> None:
        """
        Ensures the vector collection exists, creating it if necessary.

        Safe to call multiple times (idempotent).
        """
        try:
            exists = await self._client.collection_exists(self.COLLECTION_NAME)

            if not exists:
                logger.info(
                    "Collection '%s' not found — creating.", self.COLLECTION_NAME
                )
                await self._client.create_collection(
                    collection_name=self.COLLECTION_NAME,
                    vectors_config=VectorParams(
                        size=self.VECTOR_DIM,
                        distance=Distance.COSINE,
                    ),
                )
                logger.info("Collection '%s' created.", self.COLLECTION_NAME)
            else:
                logger.info("Collection '%s' verified.", self.COLLECTION_NAME)

        except Exception as exc:
            logger.error(
                "Qdrant initialization failed: %s", exc, exc_info=True
            )
            raise

    # ------------------------------------------------------------------
    # Write operations
    # ------------------------------------------------------------------

    async def upsert_vector(
        self,
        object_id: int,
        vector: List[float],
        payload: dict,
    ) -> None:
        """Persists a single embedding point."""
        await self._client.upsert(
            collection_name=self.COLLECTION_NAME,
            points=[PointStruct(id=object_id, vector=vector, payload=payload)],
            wait=True,
        )
        logger.debug("Upserted vector  id=%d", object_id)

    async def upsert_vectors_batch(
        self,
        points: List[tuple[int, List[float], dict]],
    ) -> None:
        """
        Persists multiple embedding points in a single round-trip.

        Args:
            points: Iterable of ``(object_id, vector, payload)`` tuples.
        """
        if not points:
            return

        structs = [
            PointStruct(id=oid, vector=vec, payload=pl)
            for oid, vec, pl in points
        ]
        await self._client.upsert(
            collection_name=self.COLLECTION_NAME,
            points=structs,
            wait=True,
        )
        logger.info("Batch upserted  count=%d", len(structs))

    # ------------------------------------------------------------------
    # Read operations
    # ------------------------------------------------------------------

    async def search_similar(
        self,
        query_vector: List[float],
        limit: int = 5,
        score_threshold: Optional[float] = None,
    ) -> List[VectorSearchResult]:
        """
        Finds the nearest neighbours for *query_vector*.

        Args:
            query_vector:    The embedded query.
            limit:           Maximum number of results.
            score_threshold: Drop results below this cosine similarity.
                             Pass *None* to disable (returns all up to *limit*).

        Returns:
            Ordered list of :class:`VectorSearchResult` (highest score first).
        """
        try:
            response = await self._client.query_points(
                collection_name=self.COLLECTION_NAME,
                query=query_vector,
                limit=limit,
                score_threshold=score_threshold,
                with_vectors=False,
                with_payload=False,
                search_params=SearchParams(exact=False),
            )
            results = [
                VectorSearchResult(id=int(p.id), score=p.score)
                for p in response.points
            ]
            logger.debug(
                "Vector search complete  hits=%d  top_score=%.4f",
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

    async def delete_collection(self) -> None:
        """Drops the vector index collection (destructive)."""
        logger.warning("Deleting collection '%s'.", self.COLLECTION_NAME)
        await self._client.delete_collection(
            collection_name=self.COLLECTION_NAME
        )
        logger.info("Collection '%s' deleted.", self.COLLECTION_NAME)