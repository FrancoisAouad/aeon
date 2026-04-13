"""
Dependency Injection Container
================================
Three-layer architecture: Infrastructure → Repositories → Services.

The ``ServiceFactory`` root container wires everything together and is
the only object ``main.py`` needs to import.
"""
from __future__ import annotations

from typing import AsyncIterator

import httpx
from dependency_injector import containers, providers
from qdrant_client import AsyncQdrantClient

from app.core.configs.config import configs
from app.core.libs.database import Database

# Repositories
from app.modules.rag.qdrant_repository import QdrantRepository
from app.modules.users.user_repository import UserRepository

# Services
from app.modules.auth.auth_service import AuthService
from app.modules.ollama.ollama_embedding import OllamaEmbeddingService
from app.modules.rag.rag_service import RAGService
from app.modules.users.user_service import UserService


# ---------------------------------------------------------------------------
# Resource initialisers
# Proper async setup/teardown so httpx connections are closed on shutdown.
# ---------------------------------------------------------------------------


async def _init_ollama_client(
    base_url: str, timeout: float
) -> AsyncIterator[httpx.AsyncClient]:
    """Yields a shared AsyncClient for all Ollama calls, closes it on shutdown."""
    async with httpx.AsyncClient(base_url=base_url, timeout=timeout) as client:
        yield client


# ---------------------------------------------------------------------------
# 1. Infrastructure
# ---------------------------------------------------------------------------


class Infrastructure(containers.DeclarativeContainer):

    # ── Database ─────────────────────────────────────────────────────────
    db = providers.Singleton(
        Database,
        db_url=configs.DATABASE_URI,
    )

    # ── Qdrant ───────────────────────────────────────────────────────────
    raw_qdrant_client = providers.Singleton(
        AsyncQdrantClient,
        host=configs.QDRANT_HOST,
        port=configs.QDRANT_PORT,
        api_key=(
            configs.QDRANT_API_KEY.get_secret_value()
            if configs.QDRANT_API_KEY
            else None
        ),
        prefer_grpc=True,
    )

    # ── Ollama HTTP client (shared by embedding + RAG) ───────────────────
    # providers.Resource handles async open/close via the generator above.
    ollama_client = providers.Resource(
        _init_ollama_client,
        base_url=configs.OLLAMA_BASE_URL,
        timeout=float(configs.OLLAMA_TIMEOUT),
    )

    # ── Embedding service ────────────────────────────────────────────────
    embedding_service = providers.Singleton(
        OllamaEmbeddingService,
        client=ollama_client,
        model_name=configs.OLLAMA_EMBED_MODEL,
    )


# ---------------------------------------------------------------------------
# 2. Repositories
# ---------------------------------------------------------------------------


class Repositories(containers.DeclarativeContainer):

    infra = providers.DependenciesContainer()

    user_repository = providers.Factory(
        UserRepository,
        session_factory=infra.db.provided.session,
    )

    qdrant_repository = providers.Singleton(
        QdrantRepository,
        client=infra.raw_qdrant_client,
    )


# ---------------------------------------------------------------------------
# 3. Services
# ---------------------------------------------------------------------------


class Services(containers.DeclarativeContainer):

    infra = providers.DependenciesContainer()
    repos = providers.DependenciesContainer()

    auth_service = providers.Factory(
        AuthService,
        user_repository=repos.user_repository,
    )

    user_service = providers.Factory(
        UserService,
        user_repository=repos.user_repository,
    )

    rag_service = providers.Factory(
        RAGService,
        qdrant_repository=repos.qdrant_repository,
        embedding_service=infra.embedding_service,
        db_session=infra.db.provided.session,
        ollama_client=infra.ollama_client,
        chat_model=configs.OLLAMA_CHAT_MODEL,
    )


# ---------------------------------------------------------------------------
# 4. Root container
# ---------------------------------------------------------------------------


class ServiceFactory(containers.DeclarativeContainer):
    """
    Root DI container.  Import and instantiate this in ``main.py`` only.

    Wiring is declared here so every sub-container's ``@inject``-decorated
    callables are resolved automatically when the container is created.
    """

    wiring_config = containers.WiringConfiguration(
        modules=[
            "app.api.v1.endpoints.auth",
            "app.api.v1.endpoints.user",
            "app.api.v1.endpoints.rag",
            "app.core.dependencies",
            "app.main",
        ]
    )

    infrastructure = providers.Container(Infrastructure)

    repositories = providers.Container(
        Repositories,
        infra=infrastructure,
    )

    services = providers.Container(
        Services,
        infra=infrastructure,
        repos=repositories,
    )

    # ── Convenience shortcuts used in main.py lifespan ───────────────────
    db               = infrastructure.db
    qdrant_repository = repositories.qdrant_repository