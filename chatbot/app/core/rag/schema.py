"""
RAG Schemas
===========
All data shapes for the RAG domain live here — nowhere else in the module
defines a model class. Downstream files only consume these:

* ``qdrant_repository.py`` — repository, returns :class:`VectorSearchResult`.
* ``rag_service.py``       — business logic, consumes/returns these types.
* ``api/v1/endpoints/rag.py`` — HTTP layer, request/response contracts only.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Dict, List

from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Repository-level DTOs
# ---------------------------------------------------------------------------


@dataclass(frozen=True, slots=True)
class VectorSearchResult:
    """
    A single hit returned by :meth:`QdrantRepository.search_similar`.

    Qdrant is the only persistence layer for RAG data — ``title``/``content``
    come straight out of the point's payload, no separate DB fetch needed.
    """

    id: int
    score: float
    title: str
    content: str


# ---------------------------------------------------------------------------
# Service-level DTOs
# ---------------------------------------------------------------------------


class SourceDocumentDTO(BaseModel):
    """A document to be embedded and upserted into a tenant's Qdrant collection."""

    id: int
    title: str
    content: str


class RAGResponse(BaseModel):
    """Structured response returned by :meth:`RAGService.ask`."""

    answer: str
    query: str
    sources: List[Dict[str, Any]] = []


# ---------------------------------------------------------------------------
# API request / response contracts
# ---------------------------------------------------------------------------


class RAGAskRequest(BaseModel):
    query:           str  = Field(..., min_length=1, description="Natural language question")
    top_k:           int  = Field(default=5, ge=1, le=20, description="Documents to retrieve")
    include_sources: bool = Field(default=True, description="Include source documents in response")


class SourceDocument(BaseModel):
    id:      int
    title:   str   = "Untitled"
    score:   float
    preview: str   = ""


class RAGAskResponse(BaseModel):
    answer:  str
    query:   str
    sources: List[SourceDocument] = Field(default_factory=list)


class RAGSearchRequest(BaseModel):
    query: str = Field(..., min_length=1)
    top_k: int = Field(default=5, ge=1, le=20)


class RAGSearchResponse(BaseModel):
    query:   str
    count:   int
    results: List[VectorSearchResult]
