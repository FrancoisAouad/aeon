import sys
import logging
from pathlib import Path
from contextlib import asynccontextmanager
from fastapi import FastAPI
from starlette.middleware.cors import CORSMiddleware
from datetime import datetime, timezone
import socket

from app.core.configs.config  import configs
from app.core.globals.middleware import APILoggingMiddleware
from app.core.configs.logging_config import configure_app_logging
from app.core.service_factory import ServiceFactory 
from app.api.v1.routes import routers as v1_routers

logger = logging.getLogger(__name__)

# --- Initialization Methods ---

def init_logging() -> None:
    """Configures the application logging."""
    configure_app_logging(
        service_name=configs.PROJECT_NAME,
        version=configs.VERSION,
        environment=configs.ENV
    )
    logger.info("Application logging configured successfully.")

def init_service_factory() -> ServiceFactory:
    """Initializes and wires the Service Factory (Dependency Injection)."""
    factory = ServiceFactory()
    factory.wire(modules=[sys.modules[__name__]])
    return factory

def init_middleware(app: FastAPI) -> None:
    """Registers all application middleware."""
    app.add_middleware(APILoggingMiddleware)
    
    if configs.BACKEND_CORS_ORIGINS:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=[str(origin) for origin in configs.BACKEND_CORS_ORIGINS],
            allow_credentials=True,
            allow_methods=["*"],
            allow_headers=["*"],
        )

def init_routers(app: FastAPI) -> None:
    """Includes all API routers and defines the enterprise health check."""
    app.include_router(v1_routers, prefix=configs.API_V1_STR)

    @app.get("/", tags=["System"])
    def root():
        """Root Health Check."""
        return {
            "status": "operational",
            "service": configs.PROJECT_NAME,
            "version": app.version,
            "environment": configs.ENV,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "container_id": socket.gethostname(),
        }

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Manages the application lifecycle (Startup & Shutdown) using the context manager.
    """
    logger.info("Application starting up...")
    
    factory: ServiceFactory = app.service_factory
    
    db_service = factory.db()
    qdrant_repo = factory.qdrant_repository()
    
    await db_service.initialize() 
    logger.info("Database initialized successfully.")
    
    await qdrant_repo.initialize()
    logger.info("Qdrant client initialized successfully.")
    
    yield
    
    # --- Shutdown Logic ---
    logger.info("Application shutting down...")
    
    await db_service.dispose()
    logger.info("Database connection closed.")
    
    if hasattr(qdrant_repo, 'dispose'):
        await qdrant_repo.dispose()
    logger.info("Qdrant client resources released.")

def start() -> FastAPI:
    """
    Factory function to create the FastAPI application instance.
    """
    init_logging()
    
    factory = init_service_factory()

    app = FastAPI(
        title=configs.PROJECT_NAME,
        openapi_url=f"{configs.API}/openapi.json",
        version="0.0.1",
        lifespan=lifespan
    )
    
    app.service_factory = factory 
    
    init_middleware(app)
    init_routers(app)

    return app

app = start()
service_factory = app.service_factory