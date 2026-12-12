"""Track when order status last changed for stale-status reminders

Revision ID: h8i9j0k1l2m3
Revises: g7h8i9j0k1l2
Create Date: 2026-06-25 00:00:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = "h8i9j0k1l2m3"
down_revision = "g7h8i9j0k1l2"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "orders",
        sa.Column("status_changed_at", sa.DateTime(timezone=True), nullable=True),
        schema="bzora",
    )
    op.execute(
        "UPDATE bzora.orders SET status_changed_at = COALESCE(updated_at, created_at)"
    )


def downgrade():
    op.drop_column("orders", "status_changed_at", schema="bzora")
