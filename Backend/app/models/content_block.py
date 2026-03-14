"""Content blocks - dynamic sections (hero, brand story, etc.)."""
from sqlalchemy.sql import func

from core.extension import db


class ContentBlock(db.Model):
    __tablename__ = "content_blocks"

    id = db.Column(db.BigInteger, primary_key=True, autoincrement=True)
    key = db.Column(db.String(100), nullable=False, unique=True)
    title = db.Column(db.String(255), nullable=True)
    subtitle = db.Column(db.String(500), nullable=True)
    body = db.Column(db.Text, nullable=True)
    primary_media_id = db.Column(db.BigInteger, db.ForeignKey("media.id"), nullable=True)
    extra_data = db.Column(db.JSON, nullable=True)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    sort_order = db.Column(db.Integer, nullable=False, default=0)
    created_at = db.Column(db.DateTime(timezone=True), server_default=func.now())
    updated_at = db.Column(db.DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
