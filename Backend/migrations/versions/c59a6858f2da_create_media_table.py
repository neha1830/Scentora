"""Add media table

Revision ID: c59a6858f2da
Revises:
Create Date: 2026-03-09 22:06:37.569486

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'c59a6858f2da'
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    # Create enum type only if it doesn't exist (handles re-run / leftover type)
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE scentora.mediatype AS ENUM ('IMAGE', 'VIDEO', 'DOCUMENT');
        EXCEPTION
            WHEN duplicate_object THEN NULL;
        END $$;
    """)
    op.create_table(
        'media',
        sa.Column('id', sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column('url', sa.String(2048), nullable=False),
        sa.Column('alt_text', sa.String(500), nullable=True),
        sa.Column('media_type', sa.Enum('IMAGE', 'VIDEO', 'DOCUMENT', name='mediatype', create_type=False, schema='scentora'), nullable=False),
        sa.Column('category', sa.String(100), nullable=True),
        sa.Column('file_name', sa.String(255), nullable=True),
        sa.Column('file_size', sa.Integer, nullable=True),
        sa.Column('created_at', sa.DateTime, nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime, nullable=False, server_default=sa.func.now(), onupdate=sa.func.now()),
        schema='scentora'
    )


def downgrade():
    op.drop_table('media', schema='scentora')
    op.execute('DROP TYPE IF EXISTS scentora.mediatype CASCADE')
