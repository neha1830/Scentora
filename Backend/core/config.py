"""Application configuration."""
import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

# Backend root (parent of core/)
BACKEND_DIR = Path(__file__).resolve().parent.parent


class Config:
    """Base config."""
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key")
    SQLALCHEMY_DATABASE_URI = os.getenv(
        "DATABASE_URL",
        "postgresql://nehajha@localhost:5432/scentora_db"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
