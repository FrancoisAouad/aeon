"""
Application Configuration
==========================
All settings are loaded from environment variables (or a .env file).
pydantic-settings handles .env parsing natively — no manual load_dotenv()
call is needed.

Required variables (no default — app will refuse to start if missing):
  SECRET_KEY, QDRANT_HOST
"""
from __future__ import annotations

from typing import List, Literal, Optional

from pydantic import Field, SecretStr, computed_field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


# ---------------------------------------------------------------------------
# Allowed literals — validated at startup so bad values fail fast
# ---------------------------------------------------------------------------

Environment = Literal["prod", "stage", "dev", "test"]


class Configs(BaseSettings):
    """
    Central configuration for the Aeon API.

    Pydantic-settings resolves values in this order:
      1. Environment variables
      2. .env file
      3. Field defaults
    """

    model_config: SettingsConfigDict = SettingsConfigDict(
        case_sensitive=True,
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # ── 1. Core application ──────────────────────────────────────────────
    ENV:          Environment = Field(default="dev",      description="Deployment environment.")
    VERSION:      str         = Field(default="1.0.0",    description="Service semantic version.")
    PROJECT_NAME: str         = Field(default="aeon-api", description="Service name (used in logs and OpenAPI).")

    HOST: str = Field(default="0.0.0.0", description="Uvicorn bind address.")
    PORT: int = Field(default=8000,      description="Uvicorn bind port.")

    LOG_LEVEL: Literal["debug", "info", "warning", "error", "critical"] = Field(
        default="info", description="Minimum log level."
    )

    # ── 2. API routing ───────────────────────────────────────────────────
    API_V1_STR: str = Field(default="/api/v1")

    BACKEND_CORS_ORIGINS: List[str] = Field(
        default=["*"],
        description="Allowed CORS origins. Restrict in production.",
    )

    # ── 3. Security ──────────────────────────────────────────────────────
    # aeon-ai has no user store of its own. aeon-backend authenticates the
    # end user and mints a JWT for this tenant/user; aeon-ai only verifies
    # that token's signature and expiry locally — SECRET_KEY must therefore
    # match the signing key configured on aeon-backend's side.
    SECRET_KEY: SecretStr = Field(
        ..., description="Shared JWT signing key, must match aeon-backend. Set via environment variable."
    )
    JWT_ALGORITHM: str = Field(
        default="HS256",
        description="Algorithm used to verify inter-service JWTs issued by aeon-backend.",
    )

    # ── 4. Qdrant ────────────────────────────────────────────────────────
    # Qdrant is aeon-ai's only persistence layer — see
    # app.core.qdrant.repository.QdrantRepository.
    QDRANT_HOST:    str                 = Field(...,   description="Qdrant host address.")
    QDRANT_PORT:    int                 = Field(6334,  description="Qdrant gRPC port.")
    QDRANT_API_KEY: Optional[SecretStr] = Field(None,  description="Qdrant API key (optional for local).")

    # ── 5. Ollama ────────────────────────────────────────────────────────
    OLLAMA_BASE_URL:      str = Field(default="http://127.0.0.1:11434", description="Ollama service base URL.")
    OLLAMA_EMBED_MODEL:   str = Field(default="nomic-embed-text",        description="Embedding model name.")
    OLLAMA_CHAT_MODEL:    str = Field(default="tinyllama",               description="Chat / generation model name.")
    OLLAMA_TIMEOUT:       int = Field(default=120,                       description="Ollama request timeout in seconds.")

    # ── Validators ───────────────────────────────────────────────────────

    @field_validator("BACKEND_CORS_ORIGINS", mode="before")
    @classmethod
    def _parse_cors(cls, v: object) -> List[str]:
        """Accepts a comma-separated string or a JSON list from the environment."""
        if isinstance(v, str):
            return [origin.strip() for origin in v.split(",") if origin.strip()]
        return v  # type: ignore[return-value]

    @field_validator("PORT", "QDRANT_PORT", mode="before")
    @classmethod
    def _coerce_port(cls, v: object) -> int:
        """Coerces string port values (common from .env files) to int."""
        return int(v)  # type: ignore[arg-type]

    # ── Computed properties ──────────────────────────────────────────────

    @computed_field
    @property
    def IS_PRODUCTION(self) -> bool:
        """Convenience flag — True only in the prod environment."""
        return self.ENV == "prod"


# ---------------------------------------------------------------------------
# Singleton — import this everywhere
# ---------------------------------------------------------------------------

configs = Configs()
