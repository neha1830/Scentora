"""Product-Category association (many-to-many)."""
from core.extension import db


class ProductCategory(db.Model):
    __tablename__ = "product_categories"

    id = db.Column(db.BigInteger, primary_key=True, autoincrement=True)
    product_id = db.Column(db.BigInteger, db.ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    category_id = db.Column(db.BigInteger, db.ForeignKey("categories.id", ondelete="CASCADE"), nullable=False)

    __table_args__ = (
        db.UniqueConstraint('product_id', 'category_id', name='uq_product_category'),
    )
