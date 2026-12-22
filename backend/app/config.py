from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "MediConnect"
    ENVIRONMENT: str = "development"
    API_V1_PREFIX: str = "/api/v1"
    FRONTEND_URL: str = "http://localhost:5173"
    PUBLIC_SHARE_BASE_URL: str = "http://localhost:5173/shared"
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Database (PostgreSQL in production, SQLite fallback for local dev)
    DATABASE_URL: str = "sqlite:///./mediconnect.db"

    # Security / JWT / OAuth 2.0
    SECRET_KEY: str = "dev-insecure-secret-key-change-in-production-mediconnect-2026"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_CLIENT_SECRET: str = ""
    GOOGLE_REDIRECT_URI: str = "http://localhost:8000/api/v1/auth/oauth/google/callback"

    # Storage
    STORAGE_BACKEND: str = "local"  # "local" or "cloudinary"
    LOCAL_STORAGE_DIR: str = "./storage"
    CLOUDINARY_CLOUD_NAME: str = ""
    CLOUDINARY_API_KEY: str = ""
    CLOUDINARY_API_SECRET: str = ""
    MAX_UPLOAD_SIZE_MB: int = 15

    # OCR
    TESSERACT_CMD: str = ""

    # AI Summarization
    LLM_PROVIDER: str = "groq"  # "groq" or "openai"
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "llama-3.3-70b-versatile"
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"

    # RAG & Vector DB
    VECTOR_STORE_BACKEND: str = "faiss"
    VECTOR_STORE_DIR: str = "./vector_store"
    EMBEDDING_PROVIDER: str = "local"  # "local" or "openai"

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def cloudinary_configured(self) -> bool:
        return bool(
            self.CLOUDINARY_CLOUD_NAME
            and self.CLOUDINARY_API_KEY
            and self.CLOUDINARY_API_SECRET
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
