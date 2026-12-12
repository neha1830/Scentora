"""S3 URL helpers."""

import re
from urllib.parse import urlparse


def parse_s3_url(url: str) -> tuple[str, str] | None:
    """Return (bucket, key) for standard S3 HTTPS URLs."""
    parsed = urlparse(url)
    match = re.match(r"([^.]+)\.s3\.[^.]+\.amazonaws\.com", parsed.netloc)
    if not match:
        return None
    return match.group(1), parsed.path.lstrip("/")


def presign_s3_url(url: str, expires_in: int = 3600) -> str | None:
    """Return a presigned GET URL for a private S3 object."""
    parsed = parse_s3_url(url)
    if not parsed:
        return None
    bucket, key = parsed
    try:
        import boto3

        s3 = boto3.client("s3")
        return s3.generate_presigned_url(
            "get_object",
            Params={"Bucket": bucket, "Key": key},
            ExpiresIn=expires_in,
        )
    except Exception:
        return None
