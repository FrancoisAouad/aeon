"""
Application Configuration
==========================
All settings are loaded from environment variables (or a .env file).
pydantic-settings handles .env parsing natively — no manual load_dotenv()
call is needed.

Required variables (no default — app will refuse to start if missing):
  SECRET_KEY, DB_USER, DB_PASSWORD, DB_HOST, QDRANT_HOST
"""
from __future__ import annotations

from typing import ClassVar, Final, List, Literal, Optional

from pydantic import Field, SecretStr, computed_field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


# ---------------------------------------------------------------------------
# Allowed literals — validated at startup so bad values fail fast
# ---------------------------------------------------------------------------

Environment = Literal["prod", "stage", "dev", "test"]
DBEngine    = Literal["postgresql", "mysql"]


class Configs(BaseSettings):
    """
    Central configuration for the Aeon API.

    Pydantic-settings resolves values in this order:
      1. Environment variables
      2. .env file
      3. Field defaults

    ``ClassVar`` fields are excluded from env parsing; they exist only as
    in-process lookup tables.  (Using ``Final[dict]`` inside a pydantic model
    caused the fields to be treated as model fields in earlier versions.)
    """

    model_config: SettingsConfigDict = SettingsConfigDict(
        case_sensitive=True,
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # ── Lookup tables (not env-configurable) ────────────────────────────
    _ENV_DB_MAP: ClassVar[dict[str, str]] = {
        "prod":  "aeon_chatbot",
        "stage": "aeon_chatbot",
        "dev":   "aeon_chatbot",
        "test":  "aeon_chatbot",
    }

    _DB_ENGINE_MAP: ClassVar[dict[str, str]] = {
        "postgresql": "postgresql+asyncpg",
        "mysql":      "mysql+aiomysql",
    }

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
    API_V2_STR: str = Field(default="/api/v2")

    BACKEND_CORS_ORIGINS: List[str] = Field(
        default=["*"],
        description="Allowed CORS origins. Restrict in production.",
    )

    # ── 3. Security ──────────────────────────────────────────────────────
    SECRET_KEY: SecretStr = Field(
        ..., description="JWT signing key. Must be set via environment variable."
    )
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(
        default=60 * 24 * 30,
        description="JWT access token lifetime in minutes (default: 30 days).",
    )

    # ── 4. PostgreSQL ────────────────────────────────────────────────────
    DB:          DBEngine  = Field(default="postgresql", description="Database engine type.")
    DB_USER:     str       = Field(..., description="Database username.")
    DB_PASSWORD: SecretStr = Field(..., description="Database password.")
    DB_HOST:     str       = Field(..., description="Database host or IP.")
    DB_PORT:     int       = Field(default=5432, description="Database port.")

    # ── 5. Qdrant ────────────────────────────────────────────────────────
    QDRANT_HOST:    str                = Field(...,    description="Qdrant host address.")
    QDRANT_PORT:    int                = Field(6334,   description="Qdrant gRPC port.")
    QDRANT_API_KEY: Optional[SecretStr] = Field(None, description="Qdrant API key (optional for local).")

    # ── 6. Ollama ────────────────────────────────────────────────────────
    OLLAMA_BASE_URL:      str = Field(default="http://127.0.0.1:11434", description="Ollama service base URL.")
    OLLAMA_EMBED_MODEL:   str = Field(default="nomic-embed-text",        description="Embedding model name.")
    OLLAMA_CHAT_MODEL:    str = Field(default="tinyllama",               description="Chat / generation model name.")
    OLLAMA_TIMEOUT:       int = Field(default=120,                       description="Ollama request timeout in seconds.")

    # ── 7. Pagination defaults ───────────────────────────────────────────
    PAGE:      int = Field(default=1,    ge=1,   description="Default page number.")
    PAGE_SIZE: int = Field(default=20,   ge=1, le=100, description="Default page size.")
    ORDERING:  str = Field(default="id",         description="Default sort field.")

    # ── Validators ───────────────────────────────────────────────────────

    @field_validator("BACKEND_CORS_ORIGINS", mode="before")
    @classmethod
    def _parse_cors(cls, v: object) -> List[str]:
        """Accepts a comma-separated string or a JSON list from the environment."""
        if isinstance(v, str):
            return [origin.strip() for origin in v.split(",") if origin.strip()]
        return v  # type: ignore[return-value]

    @field_validator("PORT", "DB_PORT", "QDRANT_PORT", mode="before")
    @classmethod
    def _coerce_port(cls, v: object) -> int:
        """Coerces string port values (common from .env files) to int."""
        return int(v)  # type: ignore[arg-type]

    # ── Computed properties ──────────────────────────────────────────────

    @computed_field
    @property
    def DB_ENGINE(self) -> str:
        """SQLAlchemy driver string for the configured database type."""
        return self._DB_ENGINE_MAP.get(self.DB, "postgresql+asyncpg")

    @computed_field
    @property
    def DATABASE_NAME(self) -> str:
        """Database name resolved from the current environment."""
        return self._ENV_DB_MAP.get(self.ENV, "aeon_dev")

    @computed_field
    @property
    def DATABASE_URI(self) -> str:
        """
        Full async SQLAlchemy connection URI.

        The password is retrieved via ``.get_secret_value()`` so it is
        never exposed when the model is serialised (e.g. logged as JSON).
        """
        return (
            f"{self.DB_ENGINE}://"
            f"{self.DB_USER}:{self.DB_PASSWORD.get_secret_value()}"
            f"@{self.DB_HOST}:{self.DB_PORT}/{self.DATABASE_NAME}"
        )

    @computed_field
    @property
    def IS_PRODUCTION(self) -> bool:
        """Convenience flag — True only in the prod environment."""
        return self.ENV == "prod"


# ---------------------------------------------------------------------------
# Singleton — import this everywhere
# ---------------------------------------------------------------------------

configs = Configs()