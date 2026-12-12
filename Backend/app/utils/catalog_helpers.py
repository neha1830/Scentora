"""Batch-load helpers to avoid N+1 queries in catalog serializers."""

from app.models.media import Media
from app.models.product_variant import ProductVariant
from app.utils.pricing import variant_to_dict


def media_map(media_ids: list[int | None]) -> dict[int, Media]:
    ids = list({i for i in media_ids if i})
    if not ids:
        return {}
    return {m.id: m for m in Media.query.filter(Media.id.in_(ids)).all()}


def media_dict_from_map(media_id: int | None, cache: dict[int, Media]):
    if not media_id:
        return None
    media = cache.get(media_id)
    if not media:
        return None
    return {
        "id": media.id,
        "url": media.url,
        "alt_text": media.alt_text,
        "media_type": media.media_type.value,
    }


def variants_map(product_ids: list[int]) -> dict[int, list]:
    if not product_ids:
        return {}
    rows = (
        ProductVariant.query
        .filter(ProductVariant.product_id.in_(product_ids), ProductVariant.is_active.is_(True))
        .order_by(ProductVariant.product_id, ProductVariant.sort_order, ProductVariant.size_ml)
        .all()
    )
    out: dict[int, list] = {}
    for row in rows:
        out.setdefault(row.product_id, []).append(variant_to_dict(row))
    return out


def product_dict(p, media_cache: dict[int, Media], variants_cache: dict[int, list]) -> dict:
    return {
        "id": p.id,
        "name": p.name,
        "slug": p.slug,
        "brand": p.brand,
        "short_description": p.short_description,
        "description": p.description,
        "base_price": float(p.base_price) if p.base_price is not None else None,
        "variants": variants_cache.get(p.id, []),
        "concentration": p.concentration,
        "gender": p.gender,
        "top_notes": p.top_notes,
        "heart_notes": p.heart_notes,
        "base_notes": p.base_notes,
        "longevity": p.longevity,
        "sillage": p.sillage,
        "is_featured": p.is_featured,
        "primary_media": media_dict_from_map(p.primary_media_id, media_cache),
    }


def product_list_dicts(products: list) -> list[dict]:
    if not products:
        return []
    ids = [p.id for p in products]
    mcache = media_map([p.primary_media_id for p in products])
    vcache = variants_map(ids)
    return [product_dict(p, mcache, vcache) for p in products]
