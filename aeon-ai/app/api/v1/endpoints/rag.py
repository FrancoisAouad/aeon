from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
import logging

from dependency_injector.wiring import inject, Provide
from app.core.service_factory import ServiceFactory
from app.modules.rag.rag_service import RAGService

logger = logging.getLogger("app.api.rag")
router = APIRouter(prefix="/rag", tags=["RAG"])

class RAGAskRequest(BaseModel):
    """Request model for RAG question answering."""
    query: str = Field(..., description="User's natural language question", min_length=1)
    top_k: int = Field(default=5, description="Number of documents to retrieve", ge=1, le=20)
    include_sources: bool = Field(default=True, description="Include source documents in response")


class SourceDocument(BaseModel):
    """Source document metadata."""
    id: int
    title: str = "Untitled"
    score: float
    content_preview: str = ""


class RAGAskResponse(BaseModel):
    """Response model for RAG question answering."""
    answer: str = Field(..., description="Generated answer from LLM")
    query: str = Field(..., description="Original user query")
    sources: List[SourceDocument] = Field(default_factory=list, description="Source documents used")


class RAGSearchRequest(BaseModel):
    """Request model for vector search only (no LLM generation)."""
    query: str = Field(..., description="Search query text", min_length=1)
    top_k: int = Field(default=5, description="Number of results to return", ge=1, le=20)


class RAGSearchResult(BaseModel):
    """Single search result."""
    id: int
    score: float


class RAGSearchResponse(BaseModel):
    """Response model for vector search."""
    results: List[RAGSearchResult]
    query: str
    count: int

@router.post(
    "/ask",
    response_model=RAGAskResponse,
    status_code=status.HTTP_200_OK,
    summary="Ask a question with RAG",
    description="Complete RAG pipeline: searches relevant documents, retrieves them, and generates an answer using LLM"
)
@inject 
async def rag_ask_endpoint(
    request: RAGAskRequest,
    rag_service: RAGService = Depends(Provide[ServiceFactory.services.rag_service]) 
):
    """
    Ask a question and get an AI-generated answer based on your knowledge base.
    """
    try:
        logger.info(f"RAG ask request: query='{request.query[:50]}...', top_k={request.top_k}")
        result = await rag_service.ask(
            query_text=request.query,
            top_k=request.top_k,
            include_sources=request.include_sources
        )
        response = RAGAskResponse(
            answer=result["answer"],
            query=result["query"],
            sources=[
                SourceDocument(**source)
                for source in result.get("sources", [])
            ]
        )
        
        logger.info(f"RAG ask completed successfully with {len(response.sources)} sources")
        return response
        
    except Exception as e:
        logger.error(f"Failed during RAG ask pipeline: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process RAG query: {str(e)}"
        )


@router.post(
    "/search",
    response_model=RAGSearchResponse,
    status_code=status.HTTP_200_OK,
    summary="Vector search only (no LLM)",
    description="Searches for relevant documents without generating an answer"
)
@inject
async def rag_search_endpoint(
    request: RAGSearchRequest,
    rag_service: RAGService = Depends(Provide[ServiceFactory.services.rag_service])
):
    """
    Search for relevant documents without generating an answer.
    """
    try:
        logger.info(f"RAG search request: query='{request.query[:50]}...', top_k={request.top_k}")
        results = await rag_service.find_related_objects(
            query_text=request.query,
            limit=request.top_k
        )
        response = RAGSearchResponse(
            results=[
                RAGSearchResult(id=r_id, score=r_score)
                for r_id, r_score in results
            ],
            query=request.query,
            count=len(results)
        )
        
        logger.info(f"RAG search completed with {response.count} results")
        return response
        
    except Exception as e:
        logger.error(f"Failed during RAG search: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to search: {str(e)}"
        )

@router.get(
    "/health",
    summary="Check RAG system health",
    description="Verifies that Ollama embedding and chat services are available"
)
@inject
async def rag_health_check(
    rag_service: RAGService = Depends(Provide[ServiceFactory.services.rag_service])
):
    """
    Check if the RAG system components are healthy.
    """
    try:
        embedding_health = await rag_service.embed_service.health_check()
        return {
            "status": "healthy" if embedding_health else "degraded",
            "embedding_service": "healthy" if embedding_health else "unhealthy",
        }
        
    except Exception as e:
        logger.error(f"Health check failed: {e}", exc_info=True)
        return {
            "status": "unhealthy",
            "error": str(e)
        }