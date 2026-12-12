"""Add admin permissions, email verification, and email OTPs

Revision ID: f6g7h8i9j0k1
Revises: e5f6g7h8i9j0
Create Date: 2026-06-20 00:00:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = "f6g7h8i9j0k1"
down_revision = "e5f6g7h8i9j0"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "users",
        sa.Column("email_verified", sa.Boolean(), nullable=False, server_default=sa.false()),
        schema="bzora",
    )
    op.add_column(
        "users",
        sa.Column("admin_permissions", sa.JSON(), nullable=True),
        schema="bzora",
    )
    op.execute("UPDATE bzora.users SET email_verified = true")
    op.create_table(
        "email_otps",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("otp_hash", sa.String(255), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        schema="bzora",
    )
    op.create_index("ix_email_otps_email", "email_otps", ["email"], schema="bzora")


def downgrade():
    op.drop_index("ix_email_otps_email", table_name="email_otps", schema="bzora")
    op.drop_table("email_otps", schema="bzora")
    op.drop_column("users", "admin_permissions", schema="bzora")
    op.drop_column("users", "email_verified", schema="bzora")
