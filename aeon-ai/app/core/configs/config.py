import os
from typing import List, Optional, Final

from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field, SecretStr, computed_field

try:
    from dotenv import load_dotenv
    load_dotenv() 
except ImportError:
    pass

class Configs(BaseSettings):
    """
    Core Configuration Settings for Project Aeon.
    
    Settings are loaded automatically from the environment.
    """
    
    model_config: Final[SettingsConfigDict] = SettingsConfigDict(
        case_sensitive=True,
        env_file=".env", 
        env_file_encoding='utf-8',
        extra="ignore"
    )
    
    # ----------------------------------------------------
    # 1. CORE APPLICATION & PATH SETTINGS
    # ----------------------------------------------------
    
    ENV: str = Field(default="dev", description="Application environment: prod, stage, dev, or test.")
    VERSION: str = Field(default="1.0.0", description="Current Backend Version")
    PROJECT_NAME: str = Field(default="aeon-api", description="Official project name.")
    API: str = Field(default="/api", description="Non-versioned root path for the API.") 
    API_V1_STR: str = Field(default="/api/v1")
    API_V2_STR: str = Field(default="/api/v2")

    ENV_DATABASE_MAPPER: Final[dict] = {
        "prod": "aeon",
        "stage": "aeon",
        "dev": "aeon",
        "test": "aeon",
    }
    
    # ----------------------------------------------------
    # 2. OLLAMA EMBEDDING SERVICE CONFIGURATION
    # ----------------------------------------------------
    
    OLLAMA_BASE_URL: str = Field(
        default="http://127.0.0.1:11434",
        description="Base URL for the Ollama service."
    )
    OLLAMA_MODEL_NAME: str = Field(
        default="nomic-embed-text",
        description="Ollama embedding model name (e.g., nomic-embed-text, mxbai-embed-large, all-minilm)."
    )
    OLLAMA_TIMEOUT_SECONDS: int = Field(
        default=500,
        description="Timeout in seconds for Ollama API requests."
    )
    
    # ----------------------------------------------------
    # 3. AUTHENTICATION & SECURITY
    # ----------------------------------------------------
    
    SECRET_KEY: SecretStr = Field(
        ..., 
        description="The primary key for JWT signing. MUST be set in environment variables."
    )
    
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(
        default=60 * 24 * 30, 
        description="Lifetime of the JWT access token in minutes."
    )

    BACKEND_CORS_ORIGINS: List[str] = Field(
        default=["*"], 
        description="List of allowed origins for CORS. Use specific domains in production."
    )

    # ----------------------------------------------------
    # 4. DATABASE (POSTGRESQL & QDRANT)
    # ----------------------------------------------------
    
    DB_ENGINE_MAPPER: Final[dict] = {
        "postgresql": "postgresql+asyncpg", 
        "mysql": "mysql+aiomysql",
    }
    
    DB: str = Field(default="postgresql", description="The type of database engine (e.g., postgresql).")
    DB_USER: str = Field(..., description="Database username (DB_USER).")
    DB_PASSWORD: SecretStr = Field(..., description="Database password (DB_PASSWORD).")
    DB_HOST: str = Field(..., description="Database host/IP (DB_HOST).")
    DB_PORT: int = Field(default=5432, description="Database port (DB_PORT). Default for Postgres.") 
    
    QDRANT_HOST: str = Field(..., description="Qdrant service host address (QDRANT_HOST).")
    QDRANT_PORT: int = Field(default=6333, description="Qdrant service gRPC port (QDRANT_PORT).")
    QDRANT_API_KEY: Optional[SecretStr] = Field(None, description="Qdrant API Key (QDRANT_API_KEY).")
    
    ORDERING: str = "id" 
    PAGE: int = 1
    PAGE_SIZE: int = 20
    
    # ----------------------------------------------------
    # 5. COMPUTED PROPERTIES (Derived from environment settings)
    # ----------------------------------------------------
    
    @computed_field
    @property
    def DB_ENGINE(self) -> str:
        """Determines the correct SQLAlchemy engine with async driver."""
        return self.DB_ENGINE_MAPPER.get(self.DB, "postgresql+asyncpg")

    @computed_field
    @property
    def DATABASE_NAME(self) -> str:
        """Determines the database name based on the current ENV."""
        return self.ENV_DATABASE_MAPPER.get(self.ENV, "dev-aeon")
        
    @computed_field
    @property
    def DATABASE_URI(self) -> str:
        """
        Generates the full database connection URI.
        Uses .get_secret_value() to safely retrieve the password string.
        """
        return (
            f"{self.DB_ENGINE}://"
            f"{self.DB_USER}:{self.DB_PASSWORD.get_secret_value()}@{self.DB_HOST}:"
            f"{self.DB_PORT}/{self.DATABASE_NAME}"
        )

configs = Configs()