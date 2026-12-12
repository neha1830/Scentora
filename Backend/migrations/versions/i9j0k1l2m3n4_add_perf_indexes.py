"""Add indexes for common query patterns

Revision ID: i9j0k1l2m3n4
Revises: h8i9j0k1l2m3
Create Date: 2026-06-25 00:00:00.000000
"""
from alembic import op

revision = "i9j0k1l2m3n4"
down_revision = "h8i9j0k1l2m3"
branch_labels = None
depends_on = None


def upgrade():
    op.create_index("ix_orders_status", "orders", ["status"], schema="bzora")
    op.create_index("ix_orders_user_id", "orders", ["user_id"], schema="bzora")
    op.create_index("ix_orders_created_at", "orders", ["created_at"], schema="bzora")
    op.create_index("ix_orders_status_changed_at", "orders", ["status_changed_at"], schema="bzora")
    op.create_index("ix_order_items_order_id", "order_items", ["order_id"], schema="bzora")
    op.create_index("ix_product_categories_category_id", "product_categories", ["category_id"], schema="bzora")
    op.create_index("ix_product_variants_product_id", "product_variants", ["product_id"], schema="bzora")
    op.create_index("ix_products_is_active", "products", ["is_active"], schema="bzora")
    op.create_index("ix_categories_parent_id", "categories", ["parent_id"], schema="bzora")
    op.create_index("ix_email_otps_email_created", "email_otps", ["email", "created_at"], schema="bzora")


def downgrade():
    for table, name in [
        ("orders", "ix_orders_status"),
        ("orders", "ix_orders_user_id"),
        ("orders", "ix_orders_created_at"),
        ("orders", "ix_orders_status_changed_at"),
        ("order_items", "ix_order_items_order_id"),
        ("product_categories", "ix_product_categories_category_id"),
        ("product_variants", "ix_product_variants_product_id"),
        ("products", "ix_products_is_active"),
        ("categories", "ix_categories_parent_id"),
        ("email_otps", "ix_email_otps_email_created"),
    ]:
        op.drop_index(name, table_name=table, schema="bzora")
