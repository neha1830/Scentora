"""Testimonials - customer reviews for home page."""
from sqlalchemy.sql import func

from core.extension import db


class Testimonial(db.Model):
    __tablename__ = "testimonials"

    id = db.Column(db.BigInteger, primary_key=True, autoincrement=True)
    customer_name = db.Column(db.String(255), nullable=False)
    text = db.Column(db.Text, nullable=False)
    rating = db.Column(db.Integer, nullable=True)
    media_id = db.Column(db.BigInteger, db.ForeignKey("media.id"), nullable=True)
    is_approved = db.Column(db.Boolean, nullable=False, default=False)
    sort_order = db.Column(db.Integer, nullable=False, default=0)
    created_at = db.Column(db.DateTime(timezone=True), server_default=func.now())
    updated_at = db.Column(db.DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
