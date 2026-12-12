"""Add promo_leads table for welcome offer mobile capture

Revision ID: e5f6g7h8i9j0
Revises: d4e5f6g7h8i9
Create Date: 2026-06-21 00:00:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = "e5f6g7h8i9j0"
down_revision = "d4e5f6g7h8i9"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "promo_leads",
        sa.Column("id", sa.BigInteger, autoincrement=True, nullable=False),
        sa.Column("mobile", sa.String(15), nullable=False),
        sa.Column("promo_code", sa.String(50), nullable=False, server_default="BALVARRI10"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=True,
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("mobile", name="uq_promo_leads_mobile"),
        schema="bzora",
    )


def downgrade():
    op.drop_table("promo_leads", schema="bzora")
