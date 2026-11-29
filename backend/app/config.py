import os
from pathlib import Path
from dotenv import load_dotenv
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent
ROOT_ENV_PATH = BASE_DIR.parent / ".env"

# Load local .env if present; cloud hosts like Render inject environment variables directly
if ROOT_ENV_PATH.exists():
    load_dotenv(dotenv_path=ROOT_ENV_PATH, override=False)


class Settings(BaseSettings):
    APP_NAME: str = "OFFERTRUST"
    APP_ENV: str = "development"
    DEBUG: bool = True
    SECRET_KEY: str = "offertrust-hackathon-jwt-secret-key-2026-min-32-chars"
    VAULT_MASTER_KEY: str = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 120
    INACTIVITY_LOCK_MINUTES: int = 15

    DATABASE_URL: str = "postgresql+psycopg2://postgres:postgres@localhost:5432/offertrust"
    SQLITE_FALLBACK_URL: str = f"sqlite:///{(BASE_DIR / 'offertrust.db').as_posix()}"

    BACKEND_HOST: str = "0.0.0.0"
    BACKEND_PORT: int = 8000
    FRONTEND_URL: str = "http://localhost:5173"
    ALLOWED_ORIGINS: str = ""

    TESSERACT_CMD: str = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
    UPLOAD_DIR: str = str(BASE_DIR / "uploads")

    # Gemini AI (Backend-only; never expose GEMINI_API_KEY to frontend)
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3-flash-preview"
    GEMINI_TIMEOUT_MS: int = 15000

    SIMULATE_EMAIL_OTP: bool = True
    SIMULATE_DOMAIN_DNS_CHECK: bool = True
    SIMULATE_DEEPFAKE_DETECTOR: bool = True

    model_config = SettingsConfigDict(
        env_file=str(ROOT_ENV_PATH) if ROOT_ENV_PATH.exists() else None,
        extra="ignore",
    )


settings = Settings()
if not os.path.isabs(settings.UPLOAD_DIR):
    settings.UPLOAD_DIR = str(BASE_DIR / settings.UPLOAD_DIR)
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
