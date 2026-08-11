"""
Dependency Providers
=====================
Plain FastAPI dependency injection — no third-party DI container.

This service is small enough (one repository, one service, two infra
clients) that FastAPI's own ``Depends()`` system plus ``functools.lru_cache``
*is* clean DI: constructor injection, singletons where it matters, zero
wiring step, zero decorator magic. Reach for a framework like
``dependency-injector`` only once this graph actually gets big enough that
plain functions stop being readable.

Lifecycle
---------
``get_qdrant_client``/``get_ollama_client`` are process-wide singletons
(``lru_cache`` memoizes the no-arg call). ``main.py``'s ``lifespan`` owns
closing them on shutdown — this module only constructs, never closes.
"""
from __future__ import annotations

from functools import lru_cache

import httpx
from fastapi import Depends
from qdrant_client import AsyncQdrantClient

from app.core.config import configs
from app.core.ollama.embedding_service import OllamaEmbeddingService
from app.core.qdrant.repository import QdrantRepository
from app.core.rag.service import RAGService


@lru_cache
def get_qdrant_client() -> AsyncQdrantClient:
    """Process-wide Qdrant client singleton."""
    return AsyncQdrantClient(
        host=configs.QDRANT_HOST,
        port=configs.QDRANT_PORT,
        api_key=(
            configs.QDRANT_API_KEY.get_secret_value()
            if configs.QDRANT_API_KEY
            else None
        ),
        prefer_grpc=True,
    )


@lru_cache
def get_qdrant_repository() -> QdrantRepository:
    return QdrantRepository(client=get_qdrant_client())


@lru_cache
def get_ollama_client() -> httpx.AsyncClient:
    """Process-wide Ollama HTTP client singleton, shared by embedding + chat calls."""
    return httpx.AsyncClient(
        base_url=configs.OLLAMA_BASE_URL,
        timeout=float(configs.OLLAMA_TIMEOUT),
    )


@lru_cache
def get_embedding_service() -> OllamaEmbeddingService:
    return OllamaEmbeddingService(
        client=get_ollama_client(),
        model_name=configs.OLLAMA_EMBED_MODEL,
    )


def get_rag_service(
    qdrant_repository: QdrantRepository = Depends(get_qdrant_repository),
    embedding_service: OllamaEmbeddingService = Depends(get_embedding_service),
) -> RAGService:
    """Per-request RAGService — cheap to construct, just wraps the shared singletons above."""
    return RAGService(
        qdrant_repository=qdrant_repository,
        embedding_service=embedding_service,
        ollama_client=get_ollama_client(),
        chat_model=configs.OLLAMA_CHAT_MODEL,
    )
