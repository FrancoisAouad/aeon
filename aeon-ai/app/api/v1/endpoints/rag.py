from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from typing import List, Optional
import logging

from dependency_injector.wiring import inject, Provide
from app.core.service_factory import ServiceFactory
from app.modules.rag.rag_service import RAGService, RAGResponse
from app.modules.rag.qdrant_repository import VectorSearchResult

logger = logging.getLogger("app.api.rag")
router = APIRouter(prefix="/rag", tags=["RAG"])


# ---------------------------------------------------------------------------
# Request / Response models
# ---------------------------------------------------------------------------

class RAGAskRequest(BaseModel):
    query:           str  = Field(..., min_length=1, description="Natural language question")
    top_k:           int  = Field(default=5, ge=1, le=20, description="Documents to retrieve")
    include_sources: bool = Field(default=True, description="Include source documents in response")


class SourceDocument(BaseModel):
    id:              int
    title:           str   = "Untitled"
    score:           float
    preview:         str   = ""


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


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.post(
    "/ask",
    response_model=RAGAskResponse,
    status_code=status.HTTP_200_OK,
    summary="Ask a question using RAG",
)
@inject
async def rag_ask_endpoint(
    request: RAGAskRequest,
    rag_service: RAGService = Depends(Provide[ServiceFactory.services.rag_service]),
):
    try:
        result: RAGResponse = await rag_service.ask(
            query_text=request.query,
            top_k=request.top_k,
            include_sources=request.include_sources,
        )

        return RAGAskResponse(
            answer=result.answer,
            query=result.query,
            sources=[
                SourceDocument(
                    id=s["id"],
                    title=s.get("title", "Untitled"),
                    score=s.get("score", 0.0),
                    preview=s.get("preview", ""),
                )
                for s in result.sources
            ],
        )

    except Exception as e:
        logger.error("RAG ask failed: %s", e, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process RAG query: {e}",
        )


@router.post(
    "/search",
    response_model=RAGSearchResponse,
    status_code=status.HTTP_200_OK,
    summary="Vector search without LLM generation",
)
@inject
async def rag_search_endpoint(
    request: RAGSearchRequest,
    rag_service: RAGService = Depends(Provide[ServiceFactory.services.rag_service]),
):
    try:
        results: List[VectorSearchResult] = await rag_service.find_related_objects(
            query_text=request.query,
            limit=request.top_k,
        )
        return RAGSearchResponse(query=request.query, count=len(results), results=results)

    except Exception as e:
        logger.error("RAG search failed: %s", e, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Search failed: {e}",
        )


@router.get("/health", summary="RAG system health check")
@inject
async def rag_health(
    rag_service: RAGService = Depends(Provide[ServiceFactory.services.rag_service]),
):
    try:
        healthy = await rag_service._embedder.health_check()
        return {
            "status":            "healthy" if healthy else "degraded",
            "embedding_service": "healthy" if healthy else "unhealthy",
        }
    except Exception as e:
        logger.error("RAG health check failed: %s", e)
        return {"status": "unhealthy", "error": str(e)}