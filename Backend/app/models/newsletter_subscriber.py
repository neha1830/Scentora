"""Newsletter subscribers."""
from sqlalchemy.sql import func

from core.extension import db


class NewsletterSubscriber(db.Model):
    __tablename__ = "newsletter_subscribers"

    id = db.Column(db.BigInteger, primary_key=True, autoincrement=True)
    email = db.Column(db.String(255), nullable=False, unique=True)
    subscribed_at = db.Column(db.DateTime(timezone=True), server_default=func.now())
