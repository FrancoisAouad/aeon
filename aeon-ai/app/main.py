from __future__ import annotations
import logging
import socket
import sys
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import AsyncIterator

from fastapi import FastAPI
from fastapi.responses import ORJSONResponse
from starlette.middleware.cors import CORSMiddleware

from app.api.v1.routes import routers as v1_routers
from app.core.configs.config import configs
from app.core.configs.logging_config import configure_logging
from app.core.globals.middleware import APILoggingMiddleware
from app.core.service_factory import ServiceFactory

logger = logging.getLogger(__name__)


def init_logging() -> None:
    """
    Configures structured JSON logging.

    Must be the first call in start() so every subsequent log line —
    including DI wiring and router registration — is already formatted.
    """
    configure_logging(
        service_name=configs.PROJECT_NAME,
        version=configs.VERSION,
        environment=configs.ENV,
    )


def init_service_factory() -> ServiceFactory:
    """
    Instantiates the DI container and wires it to all modules that use
    ``@inject``-decorated callables.

    Add any new endpoint / service modules to the ``modules`` list so
    dependency_injector can resolve ``Provide[...]`` annotations in them.
    """
    factory = ServiceFactory()
    factory.wire(
        modules=[
            sys.modules[__name__],
            "app.api.v1.endpoints.auth",
            # Add further endpoint / service modules here as the app grows.
        ]
    )
    logger.debug("DI container wired.")
    return factory


def init_middleware(app: FastAPI) -> None:
    """Registers middleware in the correct order (last-added = outermost)."""
    # Innermost — request/response logging
    app.add_middleware(APILoggingMiddleware)

    # Outermost — CORS (only when origins are configured)
    if configs.BACKEND_CORS_ORIGINS:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=[str(o) for o in configs.BACKEND_CORS_ORIGINS],
            allow_credentials=True,
            allow_methods=["*"],
            allow_headers=["*"],
        )


def init_routers(app: FastAPI) -> None:
    """Mounts all versioned API routers and the built-in health endpoints."""
    app.include_router(v1_routers, prefix=configs.API_V1_STR)

    # ── System endpoints ─────────────────────────────────────────────────

    @app.get("/health", tags=["System"], summary="Liveness probe")
    def health() -> dict:
        """
        Lightweight liveness probe used by Docker / Kubernetes.
        Returns 200 as long as the process is running.
        """
        return {
            "status":       "ok",
            "service":      configs.PROJECT_NAME,
            "version":      configs.VERSION,
            "environment":  configs.ENV,
            "timestamp":    datetime.now(timezone.utc).isoformat(),
            "hostname":     socket.gethostname(),
        }

    @app.get("/", tags=["System"], include_in_schema=False)
    def root() -> dict:
        """Redirects root hits to /health for convenience."""
        return health()


# ---------------------------------------------------------------------------
# Lifespan — startup / shutdown
# ---------------------------------------------------------------------------


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """
    Manages async resources for the lifetime of the application.

    Startup order:   database → qdrant
    Shutdown order:  qdrant   → database  (reverse, mirroring a stack)
    """
    factory: ServiceFactory = app.state.factory

    db_service  = factory.db()
    qdrant_repo = factory.qdrant_repository()

    # ── Startup ──────────────────────────────────────────────────────────
    logger.info("Starting up %s v%s (%s)", configs.PROJECT_NAME, configs.VERSION, configs.ENV)

    await db_service.initialize()
    logger.info("Database initialised.")

    await qdrant_repo.initialize()
    logger.info("Qdrant initialised.")

    yield

    # ── Shutdown ─────────────────────────────────────────────────────────
    logger.info("Shutting down %s…", configs.PROJECT_NAME)

    # Close in reverse initialisation order
    if hasattr(qdrant_repo, "dispose"):
        await qdrant_repo.dispose()
        logger.info("Qdrant resources released.")

    await db_service.dispose()
    logger.info("Database connection pool closed.")


# ---------------------------------------------------------------------------
# Application factory
# ---------------------------------------------------------------------------


def start() -> FastAPI:
    """
    Creates, configures, and returns the FastAPI application instance.

    Called once at module import time.  Keeping all setup inside this
    function (rather than at module scope) makes the startup sequence
    explicit and testable.
    """
    # Logging must be the very first thing — before any other module logs.
    init_logging()

    factory = init_service_factory()

    app = FastAPI(
        title=configs.PROJECT_NAME,
        version=configs.VERSION,
        openapi_url=f"{configs.API_V1_STR}/openapi.json",
        # Use orjson for faster JSON serialisation on all responses.
        default_response_class=ORJSONResponse,
        lifespan=lifespan,
    )

    # Store the DI container on app.state (the FastAPI-sanctioned location
    # for app-scoped objects) instead of as a bare attribute.
    app.state.factory = factory

    init_middleware(app)
    init_routers(app)

    logger.info(
        "Application ready",
        extra={
            "event":   {"action": "app_ready"},
            "service": {"name": configs.PROJECT_NAME, "version": configs.VERSION},
        },
    )

    return app


# ---------------------------------------------------------------------------
# Module-level app instance (referenced by uvicorn / gunicorn)
# ---------------------------------------------------------------------------

app = start()


# ---------------------------------------------------------------------------
# Local development entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host=getattr(configs, "HOST", "0.0.0.0"),
        port=getattr(configs, "PORT", 8000),
        reload=True,
        # Disable uvicorn's default logging config so our JSON formatter
        # (already registered by init_logging() above) owns all output.
        log_config=None,
    )