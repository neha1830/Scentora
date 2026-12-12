"""Default storefront copy and helpers to load or create it."""

from core.extension import db
from app.models.content_block import ContentBlock
from app.models.site_settings import SiteSettings

DEFAULT_SETTINGS = {
    "site_name": "Balvarri",
    "tagline": "Luxury Fragrances",
    "support_email": "support@balvarri.com",
    "support_phone": "",
    "currency": "INR",
    "seo_title": "Balvarri | Luxury Fragrances",
    "seo_description": "Luxury fragrances crafted for the extraordinary.",
    "footer_text": "Crafted for the discerning.",
}

DEFAULT_BLOCKS = [
    {
        "key": "home_hero",
        "title": "Elegance in Every Scent",
        "subtitle": "Discover luxury fragrances crafted for the extraordinary",
        "body": "Shop the collection",
        "sort_order": 1,
        "extra_data": {"video_url": "/hero-video.mp4"},
    },
    {
        "key": "home_featured",
        "title": "Featured",
        "subtitle": "Curated for the discerning",
        "sort_order": 2,
    },
    {
        "key": "home_arrivals",
        "title": "New Arrivals",
        "subtitle": "The latest from our atelier",
        "sort_order": 3,
    },
    {
        "key": "home_scent",
        "title": "Shop by Scent Family",
        "subtitle": "Discover Your Signature",
        "sort_order": 4,
    },
    {
        "key": "home_occasion",
        "title": "Shop by Occasion",
        "subtitle": "Find Your Moment",
        "sort_order": 5,
    },
    {
        "key": "brand_story",
        "title": "Our Story",
        "subtitle": "Crafted with passion since the beginning",
        "body": (
            "Balvarri embodies the essence of luxury perfumery. Each fragrance is a journey "
            "through the finest ingredients, blended with artistry and dedication."
        ),
        "sort_order": 6,
        "extra_data": {"image_url": ""},
    },
    {
        "key": "home_testimonials",
        "title": "Testimonials",
        "subtitle": "What our clients say",
        "sort_order": 7,
    },
    {
        "key": "newsletter",
        "title": "Stay in Touch",
        "subtitle": "Join us for exclusive offers and new arrivals",
        "body": "Subscribe",
        "sort_order": 8,
    },
    {
        "key": "promo",
        "title": "10% Off",
        "subtitle": "Your Welcome Offer",
        "body": "Enter mobile to unlock · Sitewide",
        "sort_order": 9,
        "extra_data": {
            "code": "BALVARRI10",
            "percent": 10,
            "min_amount": 0,
            "enabled": True,
            "button": "Grab Offer",
            "success_title": "Welcome to Balvarri",
            "success_text": "Use this code at checkout for 10% off.",
            "checkout_note": "Members unlock 10% off sitewide after email verification",
        },
    },
]


def block_dict(block: ContentBlock) -> dict:
    return {
        "key": block.key,
        "title": block.title or "",
        "subtitle": block.subtitle or "",
        "body": block.body or "",
        "is_active": bool(block.is_active),
        "sort_order": block.sort_order or 0,
        "extra": block.extra_data or {},
    }


def settings_dict(row: SiteSettings) -> dict:
    return {
        "site_name": row.site_name or "",
        "tagline": row.tagline or "",
        "support_email": row.support_email or "",
        "support_phone": row.support_phone or "",
        "currency": row.currency or "INR",
        "seo_title": row.seo_title or "",
        "seo_description": row.seo_description or "",
        "footer_text": row.footer_text or "",
    }


def ensure_site_content() -> tuple[SiteSettings, list[ContentBlock]]:
    row = SiteSettings.query.first()
    if not row:
        row = SiteSettings(**DEFAULT_SETTINGS)
        db.session.add(row)

    existing = {b.key: b for b in ContentBlock.query.all()}
    for spec in DEFAULT_BLOCKS:
        if spec["key"] in existing:
            continue
        db.session.add(
            ContentBlock(
                key=spec["key"],
                title=spec.get("title"),
                subtitle=spec.get("subtitle"),
                body=spec.get("body"),
                extra_data=spec.get("extra_data"),
                is_active=True,
                sort_order=spec.get("sort_order", 0),
            )
        )
    db.session.commit()
    blocks = ContentBlock.query.order_by(ContentBlock.sort_order, ContentBlock.key).all()
    return SiteSettings.query.first(), blocks
