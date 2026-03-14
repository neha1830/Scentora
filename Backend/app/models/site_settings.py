"""Site settings - global config (site name, logo, theme, etc.)."""
from sqlalchemy.sql import func

from core.extension import db


class SiteSettings(db.Model):
    __tablename__ = "site_settings"

    id = db.Column(db.BigInteger, primary_key=True, autoincrement=True)
    site_name = db.Column(db.String(255), nullable=False, default="Scentora")
    tagline = db.Column(db.String(500), nullable=True)
    logo_media_id = db.Column(db.BigInteger, db.ForeignKey("media.id"), nullable=True)
    favicon_media_id = db.Column(db.BigInteger, db.ForeignKey("media.id"), nullable=True)
    primary_color = db.Column(db.String(20), nullable=True)
    secondary_color = db.Column(db.String(20), nullable=True)
    currency = db.Column(db.String(10), nullable=False, default="INR")
    support_email = db.Column(db.String(255), nullable=True)
    support_phone = db.Column(db.String(50), nullable=True)
    seo_title = db.Column(db.String(255), nullable=True)
    seo_description = db.Column(db.String(500), nullable=True)
    footer_text = db.Column(db.Text, nullable=True)
    social_links = db.Column(db.JSON, nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), server_default=func.now())
    updated_at = db.Column(db.DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
