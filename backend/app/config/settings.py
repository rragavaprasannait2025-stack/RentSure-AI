"""Application configuration classes for RentSure AI backend."""

from datetime import timedelta
import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BASE_DIR / ".env")


def _parse_cors_origins(raw_origins: str) -> list[str]:
    return [origin.strip() for origin in raw_origins.split(",") if origin.strip()]


_DEV_SECRET_DEFAULT = "dev-only-insecure-secret-key-please-change-0123"
_DEV_JWT_DEFAULT = "dev-only-insecure-jwt-key-please-change-0123"


class BaseConfig:
    """Shared defaults across all environments."""

    SECRET_KEY = os.getenv("SECRET_KEY", _DEV_SECRET_DEFAULT)
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", _DEV_JWT_DEFAULT)
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(
        minutes=int(os.getenv("JWT_ACCESS_EXPIRES_MINUTES", "60"))
    )
    JWT_REFRESH_TOKEN_EXPIRES = timedelta(
        days=int(os.getenv("JWT_REFRESH_EXPIRES_DAYS", "7"))
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True}

    RENTAL_TAX_RATE = os.getenv("RENTAL_TAX_RATE", "0.10")
    RENTAL_CURRENCY = os.getenv("RENTAL_CURRENCY", "USD")

    CORS_ORIGINS = _parse_cors_origins(
        os.getenv("CORS_ORIGINS", "http://localhost:5173")
    )

    UPLOAD_FOLDER = str(BASE_DIR / os.getenv("UPLOAD_FOLDER", "uploads"))
    MAX_CONTENT_LENGTH = int(os.getenv("MAX_CONTENT_LENGTH_MB", "16")) * 1024 * 1024

    # Server-side AI configuration (never exposed to clients)
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    GEMINI_TIMEOUT_SECONDS = int(os.getenv("GEMINI_TIMEOUT_SECONDS", "30"))
    ASSISTANT_RATE_LIMIT_MAX = int(os.getenv("ASSISTANT_RATE_LIMIT_MAX", "20"))
    ASSISTANT_RATE_LIMIT_WINDOW_SECONDS = int(
        os.getenv("ASSISTANT_RATE_LIMIT_WINDOW_SECONDS", "60")
    )

    APP_NAME = "RentSure AI"
    API_VERSION = "0.1.0"


class DevelopmentConfig(BaseConfig):
    """Local development configuration using SQLite by default."""

    DEBUG = True
    SQLALCHEMY_DATABASE_URI = os.getenv(
        "DATABASE_URL", f"sqlite:///{(BASE_DIR / 'rentsure_dev.db').as_posix()}"
    )


class TestingConfig(BaseConfig):
    """Isolated in-memory database configuration for automated tests."""

    TESTING = True
    DEBUG = False
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"


class ProductionConfig(BaseConfig):
    """Production configuration requiring explicit secrets and database URL."""

    DEBUG = False
    SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL", "")


CONFIG_BY_NAME = {
    "development": DevelopmentConfig,
    "testing": TestingConfig,
    "production": ProductionConfig,
}


def get_config(config_name: str | None = None) -> type[BaseConfig]:
    """Return the configuration class matching the requested or current env."""
    env = (config_name or os.getenv("FLASK_ENV") or "development").lower()
    return CONFIG_BY_NAME.get(env, DevelopmentConfig)


def validate_production_config(config: dict) -> None:
    """Ensure production boots only with explicit secrets and a database URI."""
    missing = []
    if not config.get("SECRET_KEY") or config.get("SECRET_KEY") == _DEV_SECRET_DEFAULT:
        missing.append("SECRET_KEY")
    if (
        not config.get("JWT_SECRET_KEY")
        or config.get("JWT_SECRET_KEY") == _DEV_JWT_DEFAULT
    ):
        missing.append("JWT_SECRET_KEY")
    if not config.get("SQLALCHEMY_DATABASE_URI"):
        missing.append("DATABASE_URL")

    if missing:
        raise RuntimeError(
            "Production configuration missing required environment variables: "
            + ", ".join(missing)
        )
