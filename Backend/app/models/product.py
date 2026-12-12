"""Products - perfumes."""
from sqlalchemy.sql import func

from core.extension import db


class Product(db.Model):
    __tablename__ = "products"

    id = db.Column(db.BigInteger, primary_key=True, autoincrement=True)
    name = db.Column(db.String(255), nullable=False)
    slug = db.Column(db.String(255), nullable=False, unique=True)
    brand = db.Column(db.String(255), nullable=True)
    description = db.Column(db.Text, nullable=True)
    short_description = db.Column(db.String(500), nullable=True)
    primary_media_id = db.Column(db.BigInteger, db.ForeignKey("media.id"), nullable=True)
    base_price = db.Column(db.Numeric(12, 2), nullable=True)
    concentration = db.Column(db.String(50), nullable=True)
    gender = db.Column(db.String(50), nullable=True)
    top_notes = db.Column(db.String(500), nullable=True)
    heart_notes = db.Column(db.String(500), nullable=True)
    base_notes = db.Column(db.String(500), nullable=True)
    longevity = db.Column(db.String(50), nullable=True)
    sillage = db.Column(db.String(50), nullable=True)
    is_featured = db.Column(db.Boolean, nullable=False, default=False)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime(timezone=True), server_default=func.now())
    updated_at = db.Column(db.DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    variants = db.relationship(
        "ProductVariant",
        backref="product",
        cascade="all, delete-orphan",
        order_by="ProductVariant.sort_order",
    )
