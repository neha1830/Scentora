"""Categories - nav-driven collection hierarchy."""
from sqlalchemy.sql import func
from core.extension import db

class Category(db.Model):
    __tablename__ = "categories"

    id = db.Column(db.BigInteger, primary_key=True, autoincrement=True)
    name = db.Column(db.String(255), nullable=False)
    slug = db.Column(db.String(255), nullable=False, unique=True)
    parent_id = db.Column(db.BigInteger, db.ForeignKey("categories.id"), nullable=True)
    description = db.Column(db.Text, nullable=True)
    banner_media_id = db.Column(db.BigInteger, db.ForeignKey("media.id"), nullable=True)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    sort_order = db.Column(db.Integer, nullable=False, default=0)
    # Navigation fields
    nav_type = db.Column(db.String(20), nullable=True, default="dropdown")
    # dropdown = simple dropdown showing children
    # brands    = mega-menu pulling distinct product brands
    # hidden    = active category but not shown in header nav
    nav_order = db.Column(db.Integer, nullable=True, default=99)
    created_at = db.Column(db.DateTime(timezone=True), server_default=func.now())
    updated_at = db.Column(db.DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
