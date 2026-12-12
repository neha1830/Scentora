"""Mobile numbers captured from the welcome offer popup."""
from sqlalchemy.sql import func

from core.extension import db


class PromoLead(db.Model):
    __tablename__ = "promo_leads"

    id = db.Column(db.BigInteger, primary_key=True, autoincrement=True)
    mobile = db.Column(db.String(15), nullable=False, unique=True)
    promo_code = db.Column(db.String(50), nullable=False, default="BALVARRI10")
    created_at = db.Column(db.DateTime(timezone=True), server_default=func.now())
