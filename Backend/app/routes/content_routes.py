"""Content API routes - hero, content blocks."""

import re
import urllib.request
import urllib.error
from urllib.parse import urlparse

from flask import Blueprint, jsonify, request, Response, abort
from app.models.content_block import ContentBlock
from app.models.media import Media

content_bp = Blueprint("content", __name__, url_prefix="/api/content")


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

    # Always return video path when hero exists - video endpoint will 404 if no media
    video_url = "/api/content/home/hero/video"

    return jsonify({
        "title": block.title or "Elegance in Every Scent",
        "subtitle": block.subtitle or "Discover luxury fragrances crafted for the extraordinary",
        "video_url": video_url,
    })


@content_bp.route("/home/hero/video", methods=["GET"])
def get_hero_video():
    """Stream hero video from S3 - proxies to avoid CORS and direct S3 access."""
    block = ContentBlock.query.filter_by(key="home_hero", is_active=True).first()
    if not block or not block.primary_media_id:
        abort(404)

    media = Media.query.get(block.primary_media_id)
    if not media or media.media_type.value != "video":
        abort(404)

    def _stream_from_url(url, range_header=None):
        req = urllib.request.Request(url, headers={"User-Agent": "Scentora-Backend/1.0"})
        if range_header:
            req.add_header("Range", range_header)
        resp = urllib.request.urlopen(req, timeout=30)
        headers = {"Accept-Ranges": "bytes", "Content-Type": "video/mp4"}
        if "Content-Range" in resp.headers:
            headers["Content-Range"] = resp.headers["Content-Range"]
        if "Content-Length" in resp.headers:
            headers["Content-Length"] = resp.headers["Content-Length"]
        status = 206 if resp.status == 206 else 200

        def stream():
            while chunk := resp.read(64 * 1024):
                yield chunk

        return Response(stream(), status=status, headers=headers, mimetype="video/mp4")

    # Try direct fetch first (works for public S3 objects)
    range_header = request.headers.get("Range")
    try:
        return _stream_from_url(media.url, range_header)
    except urllib.error.HTTPError as e:
        if e.code != 403:
            abort(502, description=f"S3 returned {e.code}")
    except urllib.error.URLError:
        pass

    # Fallback: use boto3 for private S3 (requires AWS credentials)
    try:
        parsed = urlparse(media.url)
        # Support: bucket.s3.region.amazonaws.com/key
        match = re.match(r"([^.]+)\.s3\.[^.]+\.amazonaws\.com", parsed.netloc)
        if not match:
            abort(502, description="Invalid S3 URL format")
        bucket, key = match.group(1), parsed.path.lstrip("/")

        import boto3
        s3 = boto3.client("s3")
        params = {"Bucket": bucket, "Key": key}
        if range_header:
            params["Range"] = range_header

        resp = s3.get_object(**params)
        body = resp["Body"]
        headers = {"Accept-Ranges": "bytes", "Content-Type": "video/mp4"}
        if "ContentRange" in resp:
            headers["Content-Range"] = resp["ContentRange"]
        if "ContentLength" in resp:
            headers["Content-Length"] = str(resp["ContentLength"])
        status = 206 if range_header else 200

        def stream():
            while chunk := body.read(64 * 1024):
                yield chunk

        return Response(stream(), status=status, headers=headers, mimetype="video/mp4")
    except Exception as ex:
        abort(502, description=str(ex))
