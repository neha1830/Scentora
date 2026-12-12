"""Add customer email and admin reminder fields to orders

Revision ID: g7h8i9j0k1l2
Revises: f6g7h8i9j0k1
Create Date: 2026-06-25 00:00:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = "g7h8i9j0k1l2"
down_revision = "f6g7h8i9j0k1"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "orders",
        sa.Column("customer_email", sa.String(255), nullable=True),
        schema="bzora",
    )
    op.add_column(
        "orders",
        sa.Column("admin_reminder_count", sa.Integer(), nullable=False, server_default="0"),
        schema="bzora",
    )
    op.add_column(
        "orders",
        sa.Column("last_admin_reminder_at", sa.DateTime(timezone=True), nullable=True),
        schema="bzora",
    )


def downgrade():
    op.drop_column("orders", "last_admin_reminder_at", schema="bzora")
    op.drop_column("orders", "admin_reminder_count", schema="bzora")
    op.drop_column("orders", "customer_email", schema="bzora")
