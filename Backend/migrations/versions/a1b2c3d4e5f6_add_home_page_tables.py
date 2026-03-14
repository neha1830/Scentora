"""Add home page tables

Revision ID: a1b2c3d4e5f6
Revises: c59a6858f2da
Create Date: 2026-03-09 23:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = 'a1b2c3d4e5f6'
down_revision = 'c59a6858f2da'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'site_settings',
        sa.Column('id', sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column('site_name', sa.String(255), nullable=False, server_default='Scentora'),
        sa.Column('tagline', sa.String(500), nullable=True),
        sa.Column('logo_media_id', sa.BigInteger(), nullable=True),
        sa.Column('favicon_media_id', sa.BigInteger(), nullable=True),
        sa.Column('primary_color', sa.String(20), nullable=True),
        sa.Column('secondary_color', sa.String(20), nullable=True),
        sa.Column('currency', sa.String(10), nullable=False, server_default='INR'),
        sa.Column('support_email', sa.String(255), nullable=True),
        sa.Column('support_phone', sa.String(50), nullable=True),
        sa.Column('seo_title', sa.String(255), nullable=True),
        sa.Column('seo_description', sa.String(500), nullable=True),
        sa.Column('footer_text', sa.Text, nullable=True),
        sa.Column('social_links', sa.JSON, nullable=True),
        sa.Column('created_at', sa.DateTime, nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime, nullable=False, server_default=sa.func.now(), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['logo_media_id'], ['scentora.media.id'], ),
        sa.ForeignKeyConstraint(['favicon_media_id'], ['scentora.media.id'], ),
        schema='scentora'
    )

    op.create_table(
        'content_blocks',
        sa.Column('id', sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column('key', sa.String(100), nullable=False),
        sa.Column('title', sa.String(255), nullable=True),
        sa.Column('subtitle', sa.String(500), nullable=True),
        sa.Column('body', sa.Text, nullable=True),
        sa.Column('primary_media_id', sa.BigInteger(), nullable=True),
        sa.Column('extra_data', sa.JSON, nullable=True),
        sa.Column('is_active', sa.Boolean, nullable=False, server_default=sa.true()),
        sa.Column('sort_order', sa.Integer, nullable=False, server_default=sa.text('0')),
        sa.Column('created_at', sa.DateTime, nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime, nullable=False, server_default=sa.func.now(), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['primary_media_id'], ['scentora.media.id'], ),
        sa.UniqueConstraint('key', name='uq_content_blocks_key'),
        schema='scentora'
    )

    op.create_table(
        'categories',
        sa.Column('id', sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('slug', sa.String(255), nullable=False),
        sa.Column('parent_id', sa.BigInteger(), nullable=True),
        sa.Column('description', sa.Text, nullable=True),
        sa.Column('banner_media_id', sa.BigInteger(), nullable=True),
        sa.Column('is_active', sa.Boolean, nullable=False, server_default=sa.true()),
        sa.Column('sort_order', sa.Integer, nullable=False, server_default=sa.text('0')),
        sa.Column('created_at', sa.DateTime, nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime, nullable=False, server_default=sa.func.now(), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['parent_id'], ['scentora.categories.id'], ),
        sa.ForeignKeyConstraint(['banner_media_id'], ['scentora.media.id'], ),
        sa.UniqueConstraint('slug', name='uq_categories_slug'),
        schema='scentora'
    )

    op.create_table(
        'products',
        sa.Column('id', sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('slug', sa.String(255), nullable=False),
        sa.Column('brand', sa.String(255), nullable=True),
        sa.Column('description', sa.Text, nullable=True),
        sa.Column('short_description', sa.String(500), nullable=True),
        sa.Column('primary_media_id', sa.BigInteger(), nullable=True),
        sa.Column('base_price', sa.Numeric(12, 2), nullable=True),
        sa.Column('concentration', sa.String(50), nullable=True),
        sa.Column('gender', sa.String(50), nullable=True),
        sa.Column('top_notes', sa.String(500), nullable=True),
        sa.Column('heart_notes', sa.String(500), nullable=True),
        sa.Column('base_notes', sa.String(500), nullable=True),
        sa.Column('longevity', sa.String(50), nullable=True),
        sa.Column('sillage', sa.String(50), nullable=True),
        sa.Column('is_featured', sa.Boolean, nullable=False, server_default=sa.false()),
        sa.Column('is_active', sa.Boolean, nullable=False, server_default=sa.true()),
        sa.Column('created_at', sa.DateTime, nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime, nullable=False, server_default=sa.func.now(), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['primary_media_id'], ['scentora.media.id'], ),
        sa.UniqueConstraint('slug', name='uq_products_slug'),
        schema='scentora'
    )

    op.create_table(
        'product_categories',
        sa.Column('id', sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column('product_id', sa.BigInteger(), nullable=False),
        sa.Column('category_id', sa.BigInteger(), nullable=False),
        sa.ForeignKeyConstraint(['product_id'], ['scentora.products.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['category_id'], ['scentora.categories.id'], ondelete='CASCADE'),
        sa.UniqueConstraint('product_id', 'category_id', name='uq_product_category'),
        schema='scentora'
    )

    op.create_table(
        'testimonials',
        sa.Column('id', sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column('customer_name', sa.String(255), nullable=False),
        sa.Column('text', sa.Text, nullable=False),
        sa.Column('rating', sa.Integer, nullable=True),
        sa.Column('media_id', sa.BigInteger(), nullable=True),
        sa.Column('is_approved', sa.Boolean, nullable=False, server_default=sa.false()),
        sa.Column('sort_order', sa.Integer, nullable=False, server_default=sa.text('0')),
        sa.Column('created_at', sa.DateTime, nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime, nullable=False, server_default=sa.func.now(), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['media_id'], ['scentora.media.id'], ),
        schema='scentora'
    )

    op.create_table(
        'newsletter_subscribers',
        sa.Column('id', sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column('email', sa.String(255), nullable=False),
        sa.Column('subscribed_at', sa.DateTime, nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint('email', name='uq_newsletter_subscribers_email'),
        schema='scentora'
    )


def downgrade():
    op.drop_table('newsletter_subscribers', schema='scentora')
    op.drop_table('testimonials', schema='scentora')
    op.drop_table('product_categories', schema='scentora')
    op.drop_table('products', schema='scentora')
    op.drop_table('categories', schema='scentora')
    op.drop_table('content_blocks', schema='scentora')
    op.drop_table('site_settings', schema='scentora')
