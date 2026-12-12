"""Product size variants — ml sizes with actual / selling / discount pricing."""
from sqlalchemy.sql import func

from core.extension import db


class ProductVariant(db.Model):
    __tablename__ = "product_variants"

    id = db.Column(db.BigInteger, primary_key=True, autoincrement=True)
    product_id = db.Column(
        db.BigInteger,
        db.ForeignKey("products.id", ondelete="CASCADE"),
        nullable=False,
    )
    size_ml = db.Column(db.Integer, nullable=False)
    actual_price = db.Column(db.Numeric(12, 2), nullable=False)
    selling_price = db.Column(db.Numeric(12, 2), nullable=True)
    discount_percent = db.Column(db.Numeric(5, 2), nullable=True)
    sort_order = db.Column(db.Integer, nullable=False, default=0)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime(timezone=True), server_default=func.now())
    updated_at = db.Column(
        db.DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
    )

    __table_args__ = (
        db.UniqueConstraint("product_id", "size_ml", name="uq_product_variants_product_size"),
    )
