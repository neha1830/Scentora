"""One-time codes for email verification."""
from sqlalchemy.sql import func

from core.extension import db


class EmailOtp(db.Model):
    __tablename__ = "email_otps"

    id = db.Column(db.BigInteger, primary_key=True, autoincrement=True)
    email = db.Column(db.String(255), nullable=False, index=True)
    otp_hash = db.Column(db.String(255), nullable=False)
    expires_at = db.Column(db.DateTime(timezone=True), nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), server_default=func.now())
