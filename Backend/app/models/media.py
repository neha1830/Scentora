"""Media model - stores S3 URLs for images/videos."""
from sqlalchemy import String, DateTime, Enum
from sqlalchemy.sql import func
import enum

from core.extension import db


class MediaType(str, enum.Enum):
    IMAGE = "image"
    VIDEO = "video"
    DOCUMENT = "document"


class Media(db.Model):
    __tablename__ = "media"

    id = db.Column(db.BigInteger, primary_key=True, autoincrement=True)
    url = db.Column(db.String(2048), nullable=False)
    alt_text = db.Column(db.String(500), default="")
    media_type = db.Column(db.Enum(MediaType), nullable=False, default=MediaType.IMAGE)
    category = db.Column(db.String(100), default="")
    file_name = db.Column(db.String(255), nullable=True)
    file_size = db.Column(db.Integer, nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), server_default=func.now())
    updated_at = db.Column(db.DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
