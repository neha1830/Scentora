"""Content API routes - hero, content blocks."""

import os

from flask import Blueprint, jsonify, redirect, abort
from app.models.content_block import ContentBlock
from app.models.media import Media
from app.utils.s3_helpers import presign_s3_url

content_bp = Blueprint("content", __name__, url_prefix="/api/content")

# Served from the frontend static host (nginx) — avoids proxying video through the API.
HERO_VIDEO_STATIC_PATH = os.getenv("HERO_VIDEO_STATIC_PATH", "/hero-video.mp4")


@content_bp.route("/site", methods=["GET"])
def get_site():
    """Store name, contact details, and every editable homepage section."""
    from app.services.site_content import ensure_site_content, settings_dict, block_dict

    settings, blocks = ensure_site_content()
    return jsonify({
        "settings": settings_dict(settings),
        "blocks": {b.key: block_dict(b) for b in blocks if b.is_active},
    })


@content_bp.route("/home/hero", methods=["GET"])
def get_home_hero():
    """Get hero section content (title, subtitle, video URL)."""
    block = ContentBlock.query.filter_by(key="home_hero", is_active=True).first()
    if not block:
        return jsonify({
            "title": "Elegance in Every Scent",
            "subtitle": "Discover luxury fragrances crafted for the extraordinary",
            "video_url": None,
        })

    extra = block.extra_data or {}
    video_url = extra.get("video_url") or (HERO_VIDEO_STATIC_PATH if block.primary_media_id else HERO_VIDEO_STATIC_PATH)

    return jsonify({
        "title": block.title or "Elegance in Every Scent",
        "subtitle": block.subtitle or "Discover luxury fragrances crafted for the extraordinary",
        "video_url": video_url,
        "button": block.body or "Shop the collection",
    })


@content_bp.route("/home/hero/video", methods=["GET"])
def get_hero_video():
    """Redirect to S3 presigned URL — legacy path; prefer static /hero-video.mp4 on the site."""
    block = ContentBlock.query.filter_by(key="home_hero", is_active=True).first()
    if not block or not block.primary_media_id:
        abort(404)

    media = Media.query.get(block.primary_media_id)
    if not media or media.media_type.value != "video":
        abort(404)

    signed_url = presign_s3_url(media.url, expires_in=3600)
    if not signed_url:
        abort(502, description="Could not generate video URL")

    return redirect(signed_url, 302)
