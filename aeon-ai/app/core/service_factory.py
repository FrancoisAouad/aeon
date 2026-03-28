import httpx
from dependency_injector import containers, providers
from qdrant_client import AsyncQdrantClient

from app.core.configs.config import configs
from app.core.libs.database import Database

# Repositories
from app.modules.rag.qdrant_repository import QdrantRepository
from app.modules.users.user_repository import UserRepository

# Services
from app.modules.ollama.ollama_embedding import OllamaEmbeddingService
from app.modules.rag.rag_service import RAGService
from app.modules.auth.auth_service import AuthService
from app.modules.users.user_service import UserService


# ==============================================================================
# 1. INFRASTRUCTURE LAYER
# ==============================================================================
class Infrastructure(containers.DeclarativeContainer):
    
    # Database
    db = providers.Singleton(Database, db_url=configs.DATABASE_URI)
    db_session_factory = providers.Callable(db.provided.session)

    # Vector DB (Raw Client)
    raw_qdrant_client = providers.Singleton(
        AsyncQdrantClient,
        host=configs.QDRANT_HOST,
        port=configs.QDRANT_PORT,
        api_key=configs.QDRANT_API_KEY,
        prefer_grpc=True
    )

    # Embedding Service
    embedding_service = providers.Singleton(OllamaEmbeddingService)

    # HTTP Client
    http_client = providers.Resource(
        httpx.AsyncClient,
        base_url=f"{configs.OLLAMA_BASE_URL}",
        timeout=3000.0
    )


# ==============================================================================
# 2. REPOSITORY LAYER
# ==============================================================================
class Repositories(containers.DeclarativeContainer):
    
    infra = providers.DependenciesContainer()

    user_repository = providers.Factory(
        UserRepository,
        session_factory=infra.db_session_factory
    )

    qdrant_repository = providers.Singleton(
        QdrantRepository,
        client=infra.raw_qdrant_client
    )


# ==============================================================================
# 3. SERVICE LAYER
# ==============================================================================
class Services(containers.DeclarativeContainer):
    
    infra = providers.DependenciesContainer()
    repos = providers.DependenciesContainer()

    auth_service = providers.Factory(
        AuthService,
        user_repository=repos.user_repository
    )

    user_service = providers.Factory(
        UserService,
        user_repository=repos.user_repository
    )

    rag_service = providers.Factory(
        RAGService,
        qdrant_repository=repos.qdrant_repository,
        embedding_service=infra.embedding_service,
        db_session=infra.db_session_factory,
        http_client=infra.http_client
    )


# ==============================================================================
# 4. MAIN FACTORY
# ==============================================================================
class ServiceFactory(containers.DeclarativeContainer):
    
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
        infra=infrastructure
    )
    
    services = providers.Container(
        Services,
        infra=infrastructure,
        repos=repositories
    )

    db = infrastructure.db
    qdrant_repository = repositories.qdrant_repository