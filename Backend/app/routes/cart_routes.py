"""Account bag. Prices are refreshed on every read; unavailable lines are dropped."""
from flask import Blueprint, jsonify, request, g

from core.extension import db
from app.models.cart_item import CartItem
from app.models.product import Product
from app.models.product_variant import ProductVariant
from app.models.media import Media
from app.routes.auth_routes import require_auth
from app.utils.pricing import resolve_selling_price

cart_bp = Blueprint("cart", __name__, url_prefix="/api/cart")

MAX_QTY = 99


def _line_price(product: Product, variant: ProductVariant | None) -> float:
    if variant is not None:
        return resolve_selling_price(
            variant.actual_price,
            variant.selling_price,
            variant.discount_percent,
        ) or 0
    if product.base_price is None:
        return 0
    return float(round(float(product.base_price)))


def _refresh(user_id: int) -> list[dict]:
    """Return the account bag with current prices. Drop lines that can no longer be sold."""
    rows = (
        CartItem.query.filter_by(user_id=user_id)
        .order_by(CartItem.id.asc())
        .all()
    )
    items = []
    dirty = False
    for row in rows:
        product = Product.query.get(row.product_id)
        if not product or not product.is_active:
            db.session.delete(row)
            dirty = True
            continue
        variant = None
        if row.size_ml is not None:
            variant = ProductVariant.query.filter_by(
                product_id=product.id,
                size_ml=row.size_ml,
                is_active=True,
            ).first()
            if variant is None:
                db.session.delete(row)
                dirty = True
                continue
        media = Media.query.get(product.primary_media_id) if product.primary_media_id else None
        items.append({
            "id": product.id,
            "sizeMl": row.size_ml,
            "slug": product.slug,
            "name": product.name,
            "brand": product.brand,
            "price": _line_price(product, variant),
            "imageUrl": media.url if media else None,
            "quantity": row.quantity,
        })
    if dirty:
        db.session.commit()
    return items


def _replace(user_id: int, raw_items) -> list[dict]:
    merged: dict[tuple, int] = {}
    if isinstance(raw_items, list):
        for raw in raw_items:
            if not isinstance(raw, dict):
                continue
            try:
                product_id = int(raw.get("id"))
                quantity = int(raw.get("quantity") or 0)
            except (TypeError, ValueError):
                continue
            if quantity < 1:
                continue
            size_raw = raw.get("sizeMl", raw.get("size_ml"))
            size_ml = None
            if size_raw is not None and size_raw != "":
                try:
                    size_ml = int(size_raw)
                except (TypeError, ValueError):
                    continue
            key = (product_id, size_ml)
            merged[key] = min(MAX_QTY, merged.get(key, 0) + quantity)

    CartItem.query.filter_by(user_id=user_id).delete()
    for (product_id, size_ml), quantity in merged.items():
        product = Product.query.get(product_id)
        if not product or not product.is_active:
            continue
        if size_ml is not None:
            variant = ProductVariant.query.filter_by(
                product_id=product.id,
                size_ml=size_ml,
                is_active=True,
            ).first()
            if variant is None:
                continue
        db.session.add(CartItem(
            user_id=user_id,
            product_id=product_id,
            size_ml=size_ml,
            quantity=quantity,
        ))
    db.session.commit()
    return _refresh(user_id)


@cart_bp.route("", methods=["GET"])
@require_auth
def get_cart():
    return jsonify({"items": _refresh(g.user.id)})


@cart_bp.route("", methods=["PUT"])
@require_auth
def put_cart():
    data = request.get_json(silent=True) or {}
    items = _replace(g.user.id, data.get("items"))
    return jsonify({"items": items})
