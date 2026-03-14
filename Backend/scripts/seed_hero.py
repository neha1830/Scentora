#!/usr/bin/env python3
"""
Seed hero section data (media + content block).
Run from project root: python -m Backend.scripts.seed_hero

Set HERO_VIDEO_URL env var or edit below. Example S3 URL:
https://scentora-media-dev.s3.ap-south-1.amazonaws.com/home/hero-video.mp4
"""

import os
import sys

# Add Backend to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app import create_app
from app.models.media import Media, MediaType
from app.models.content_block import ContentBlock
from core.extension import db


# Set via env: export HERO_VIDEO_URL="https://scentora-media-dev.s3.ap-south-1.amazonaws.com/home/hero-video.mp4"
HERO_VIDEO_URL = os.getenv(
    "HERO_VIDEO_URL",
    "https://scentora-media-dev.s3.ap-south-1.amazonaws.com/home/hero-video.mp4"  # Edit with your S3 URL
)


def seed_hero():
    app = create_app()
    with app.app_context():
        # Check if hero block already exists
        existing = ContentBlock.query.filter_by(key="home_hero").first()
        if existing:
            print("Hero block already exists. Update HERO_VIDEO_URL and run again to update.")
            return

        # Create media row for the hero video
        media = Media(
            url=HERO_VIDEO_URL,
            alt_text="Scentora hero - luxury perfume",
            media_type=MediaType.VIDEO,
            category="hero",
        )
        db.session.add(media)
        db.session.flush()  # Get media.id

        # Create content block
        block = ContentBlock(
            key="home_hero",
            title="Elegance in Every Scent",
            subtitle="Discover luxury fragrances crafted for the extraordinary",
            primary_media_id=media.id,
            is_active=True,
            sort_order=0,
        )
        db.session.add(block)
        db.session.commit()
        print(f"Seeded hero: video URL = {HERO_VIDEO_URL}")


if __name__ == "__main__":
    seed_hero()
