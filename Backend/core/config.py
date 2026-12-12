"""Application configuration."""
import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

# Backend root (parent of core/)
BACKEND_DIR = Path(__file__).resolve().parent.parent


def _cors_origins() -> list[str]:
    raw = os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    )
    return [o.strip() for o in raw.split(",") if o.strip()]


class Config:
    """Base config."""
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key")
    SQLALCHEMY_DATABASE_URI = os.getenv(
        "DATABASE_URL",
        "postgresql://nehajha@localhost:5432/scentora_db"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {
        "pool_pre_ping": True,
        "pool_recycle": 300,
        "pool_size": 5,
        "max_overflow": 10,
    }
    CORS_ORIGINS = _cors_origins()

    # Email (GoDaddy SMTP for support@balvarri.com)
    SMTP_HOST = os.getenv("SMTP_HOST", "smtpout.secureserver.net")
    SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USER = os.getenv("SMTP_USER", "support@balvarri.com")
    SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
    MAIL_FROM = os.getenv("MAIL_FROM", "support@balvarri.com")
    MAIL_FROM_NAME = os.getenv("MAIL_FROM_NAME", "Balvarri Support")
    ADMIN_NOTIFY_EMAIL = os.getenv("ADMIN_NOTIFY_EMAIL", "support@balvarri.com")
    FRONTEND_URL = os.getenv("FRONTEND_URL", "https://balvarri.com").rstrip("/")
