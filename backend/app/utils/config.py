"""Configuration management for Smart Agriculture Assistant backend."""

from functools import lru_cache
from pathlib import Path
from typing import List
import os
from dotenv import load_dotenv

# Resolve project directories relative to backend/app/utils/config.py
APP_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = APP_DIR.parent
PROJECT_ROOT = BACKEND_DIR.parent

# Load .env from backend/ or project root
for env_candidate in (BACKEND_DIR / ".env", PROJECT_ROOT / ".env"):
    if env_candidate.exists():
        load_dotenv(dotenv_path=env_candidate, override=False)


def _resolve_path(env_val: str, default_rel: Path) -> Path:
    if env_val:
        p = Path(env_val)
        return p if p.is_absolute() else (BACKEND_DIR / p).resolve()
    return default_rel.resolve()


class Settings:
    """Application settings loaded from environment variables."""

    def __init__(self) -> None:
        self.APP_NAME: str = os.getenv("APP_NAME", "Smart Agriculture Assistant")
        self.APP_ENV: str = os.getenv("APP_ENV", "development")
        self.DEBUG: bool = os.getenv("DEBUG", "true").lower() in ("1", "true", "yes")

        cors_raw = os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000",
        )
        self.CORS_ORIGINS: List[str] = [
            origin.strip() for origin in cors_raw.split(",") if origin.strip()
        ]

        # Security
        self.JWT_SECRET_KEY: str = os.getenv(
            "JWT_SECRET_KEY",
            "dev-only-insecure-secret-change-in-production-32chars",
        )
        self.JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
        self.JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = int(
            os.getenv("JWT_ACCESS_TOKEN_EXPIRE_MINUTES", "1440")
        )

        # Database
        default_sqlite = f"sqlite:///{(BACKEND_DIR / 'smart_agriculture_dev.db').as_posix()}"
        self.DATABASE_URL: str = os.getenv("DATABASE_URL", default_sqlite)

        # Weather API
        self.WEATHER_PROVIDER: str = (
            os.getenv("WEATHER_PROVIDER", "open_meteo").strip().lower().replace("-", "_")
        )
        self.OPENWEATHER_API_KEY: str = os.getenv("OPENWEATHER_API_KEY", "").strip()
        self.WEATHER_CACHE_TTL_SECONDS: int = int(
            os.getenv("WEATHER_CACHE_TTL_SECONDS", "1200")
        )
        self.WEATHER_STALE_MAX_AGE_SECONDS: int = int(
            os.getenv("WEATHER_STALE_MAX_AGE_SECONDS", "7200")
        )

        # LLM Chatbot
        self.LLM_PROVIDER: str = os.getenv("LLM_PROVIDER", "gemini").lower()
        self.GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
        self.GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
        self.OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "").strip()
        self.OPENAI_MODEL: str = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

        # Paths
        self.MODEL_DIR: Path = _resolve_path(
            os.getenv("MODEL_DIR", ""), PROJECT_ROOT / "trained_models"
        )
        self.DATASET_DIR: Path = _resolve_path(
            os.getenv("DATASET_DIR", ""), PROJECT_ROOT / "datasets"
        )
        self.KNOWLEDGE_BASE_DIR: Path = _resolve_path(
            os.getenv("KNOWLEDGE_BASE_DIR", ""), PROJECT_ROOT / "datasets" / "knowledge_base"
        )
        self.UPLOAD_DIR: Path = _resolve_path(
            os.getenv("UPLOAD_DIR", ""), BACKEND_DIR / "uploads"
        )
        self.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
        self.MODEL_DIR.mkdir(parents=True, exist_ok=True)


@lru_cache()
def get_settings() -> Settings:
    return Settings()
