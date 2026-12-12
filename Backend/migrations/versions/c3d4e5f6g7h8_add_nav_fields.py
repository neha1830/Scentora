"""Add nav_type and nav_order to categories

Revision ID: c3d4e5f6g7h8
Revises: b2c3d4e5f6g7
Create Date: 2026-03-28 00:00:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = 'c3d4e5f6g7h8'
down_revision = 'b2c3d4e5f6g7'
branch_labels = None
depends_on = None

def upgrade():
    op.add_column('categories',
        sa.Column('nav_type', sa.String(20), nullable=True, server_default='dropdown'),
        schema='bzora')
    op.add_column('categories',
        sa.Column('nav_order', sa.Integer, nullable=True, server_default='99'),
        schema='bzora')

def downgrade():
    op.drop_column('categories', 'nav_type', schema='bzora')
    op.drop_column('categories', 'nav_order', schema='bzora')
