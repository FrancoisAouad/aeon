"""
RAG Endpoints
=============
HTTP layer only — request parsing, auth, delegating to :class:`RAGService`,
and mapping its result onto a response model. No data-shape definitions
live here; see ``app.core.rag.schema`` for those.
"""

import logging
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.dependencies import get_current_tenant
from app.core.auth.token_schema import TokenPayload
from app.core.providers import get_rag_service
from app.core.rag.schema import (
    RAGAskRequest,
    RAGAskResponse,
    RAGSearchRequest,
    RAGSearchResponse,
    SourceDocument,
    VectorSearchResult,
)
from app.core.rag.service import RAGResponse, RAGService

logger = logging.getLogger("app.api.rag")
router = APIRouter(prefix="/rag", tags=["RAG"])


@router.post(
    "/ask",
    response_model=RAGAskResponse,
    status_code=status.HTTP_200_OK,
    summary="Ask a question using RAG",
)
async def rag_ask_endpoint(
    request: RAGAskRequest,
    tenant: TokenPayload = Depends(get_current_tenant),
    rag_service: RAGService = Depends(get_rag_service),
):
    try:
        logger.info("RAG ask  tenant=%s", tenant.tenant_id)
        result: RAGResponse = await rag_service.ask(
            tenant_id=tenant.tenant_id,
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
async def rag_search_endpoint(
    request: RAGSearchRequest,
    tenant: TokenPayload = Depends(get_current_tenant),
    rag_service: RAGService = Depends(get_rag_service),
):
    try:
        logger.info("RAG search  tenant=%s", tenant.tenant_id)
        results: List[VectorSearchResult] = await rag_service.find_related_objects(
            tenant_id=tenant.tenant_id,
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
async def rag_health(
    rag_service: RAGService = Depends(get_rag_service),
):
    try:
        healthy = await rag_service.health_check()
        return {
            "status":            "healthy" if healthy else "degraded",
            "embedding_service": "healthy" if healthy else "unhealthy",
        }
    except Exception as e:
        logger.error("RAG health check failed: %s", e)
        return {"status": "unhealthy", "error": str(e)}
