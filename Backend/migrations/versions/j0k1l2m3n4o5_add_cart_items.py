"""Account-backed shopping bag

Revision ID: j0k1l2m3n4o5
Revises: i9j0k1l2m3n4
Create Date: 2026-12-12 00:00:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = "j0k1l2m3n4o5"
down_revision = "i9j0k1l2m3n4"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "cart_items",
        sa.Column("id", sa.BigInteger, autoincrement=True, nullable=False),
        sa.Column("user_id", sa.BigInteger, nullable=False),
        sa.Column("product_id", sa.BigInteger, nullable=False),
        sa.Column("size_ml", sa.Integer, nullable=True),
        sa.Column("quantity", sa.Integer, nullable=False, server_default="1"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=True,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=True,
        ),
        sa.ForeignKeyConstraint(["user_id"], ["bzora.users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["product_id"], ["bzora.products.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        schema="bzora",
    )
    op.create_index("ix_cart_items_user_id", "cart_items", ["user_id"], schema="bzora")
    op.execute(
        """
        CREATE UNIQUE INDEX uq_cart_user_product_size
        ON bzora.cart_items (user_id, product_id, COALESCE(size_ml, -1))
        """
    )


def downgrade():
    op.execute("DROP INDEX IF EXISTS bzora.uq_cart_user_product_size")
    op.drop_index("ix_cart_items_user_id", table_name="cart_items", schema="bzora")
    op.drop_table("cart_items", schema="bzora")
