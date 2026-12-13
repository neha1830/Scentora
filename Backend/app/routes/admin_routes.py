"""Admin CRUD routes - products, categories, orders, stats."""

import datetime
import time

from flask import Blueprint, jsonify, request, g
from sqlalchemy import func
from sqlalchemy.orm import joinedload

from core.extension import db
from app.models.product import Product
from app.models.product_variant import ProductVariant
from app.models.category import Category
from app.models.media import Media
from app.models.product_category import ProductCategory
from app.models.order import Order, OrderItem
from app.models.user import User
from app.routes.auth_routes import require_auth, require_permission
from app.utils.permissions import normalize_permissions, user_has_permission
from app.services.order_notifications import notify_order_status_changed
from app.utils.async_tasks import run_in_background
from app.utils.pricing import resolve_selling_price, variant_to_dict, variant_to_admin_dict

ALLOWED_SIZES_ML = [15, 30, 50, 75, 100, 200, 500]

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")

_stats_cache: dict = {"data": None, "at": 0.0}
_STATS_TTL = 60


@admin_bp.route("/stats", methods=["GET"])
@require_permission("dashboard")
def stats():
    now = time.time()
    if _stats_cache["data"] and now - _stats_cache["at"] < _STATS_TTL:
        return jsonify(_stats_cache["data"])

    data = {
        "products": db.session.query(func.count(Product.id)).filter(Product.is_active.is_(True)).scalar() or 0,
        "categories": db.session.query(func.count(Category.id)).filter(Category.is_active.is_(True)).scalar() or 0,
        "orders": db.session.query(func.count(Order.id)).scalar() or 0,
        "users": db.session.query(func.count(User.id)).filter(User.is_active.is_(True), User.is_admin.is_(False)).scalar() or 0,
        "pending_orders": db.session.query(func.count(Order.id)).filter(Order.status == "pending").scalar() or 0,
    }
    _stats_cache["data"] = data
    _stats_cache["at"] = now
    return jsonify(data)


# ---------------------------------------------------------------------------
# Products
# ---------------------------------------------------------------------------

def _product_variants(p: Product) -> list:
    rows = (
        ProductVariant.query
        .filter_by(product_id=p.id, is_active=True)
        .order_by(ProductVariant.sort_order, ProductVariant.size_ml)
        .all()
    )
    return [variant_to_admin_dict(v) for v in rows]


def _product_dict(p: Product) -> dict:
    media = Media.query.get(p.primary_media_id) if p.primary_media_id else None
    cats = (
        db.session.query(Category)
        .join(ProductCategory, Category.id == ProductCategory.category_id)
        .filter(ProductCategory.product_id == p.id)
        .all()
    )
    return {
        "id": p.id,
        "name": p.name,
        "slug": p.slug,
        "brand": p.brand,
        "short_description": p.short_description,
        "description": p.description,
        "base_price": float(p.base_price) if p.base_price is not None else None,
        "concentration": p.concentration,
        "gender": p.gender,
        "top_notes": p.top_notes,
        "heart_notes": p.heart_notes,
        "base_notes": p.base_notes,
        "longevity": p.longevity,
        "sillage": p.sillage,
        "is_featured": p.is_featured,
        "is_active": p.is_active,
        "primary_media_url": media.url if media else None,
        "category_ids": [c.id for c in cats],
        "variants": _product_variants(p),
    }


@admin_bp.route("/products", methods=["GET"])
@require_permission("products")
def list_products():
    page = max(1, int(request.args.get("page", 1)))
    per_page = min(int(request.args.get("per_page", 20)), 100)
    search = request.args.get("q", "")

    query = Product.query
    if search:
        query = query.filter(Product.name.ilike(f"%{search}%"))
    query = query.order_by(Product.name)

    total = query.count()
    products = query.offset((page - 1) * per_page).limit(per_page).all()
    return jsonify({
        "products": [_product_dict(p) for p in products],
        "pagination": {"page": page, "per_page": per_page, "total": total,
                       "pages": max(1, (total + per_page - 1) // per_page)},
    })


@admin_bp.route("/products", methods=["POST"])
@require_permission("products")
def create_product():
    data = request.get_json(silent=True) or {}
    if not data.get("name") or not data.get("slug"):
        return jsonify({"error": "name and slug are required."}), 400
    if Product.query.filter_by(slug=data["slug"]).first():
        return jsonify({"error": "Slug already exists."}), 409

    media_id = _upsert_media(data.get("primary_media_url"))
    p = Product(
        name=data["name"], slug=data["slug"],
        brand=data.get("brand"), short_description=data.get("short_description"),
        description=data.get("description"),
        base_price=data.get("base_price"), concentration=data.get("concentration"),
        gender=data.get("gender"), top_notes=data.get("top_notes"),
        heart_notes=data.get("heart_notes"), base_notes=data.get("base_notes"),
        longevity=data.get("longevity"), sillage=data.get("sillage"),
        is_featured=bool(data.get("is_featured", False)),
        is_active=bool(data.get("is_active", True)),
        primary_media_id=media_id,
    )
    db.session.add(p)
    db.session.flush()
    _sync_categories(p.id, data.get("category_ids", []))
    _sync_variants(p, data.get("variants", []))
    db.session.commit()
    return jsonify(_product_dict(p)), 201


@admin_bp.route("/products/<int:product_id>", methods=["PUT"])
@require_permission("products")
def update_product(product_id: int):
    p = Product.query.get_or_404(product_id)
    data = request.get_json(silent=True) or {}

    for field in ["name", "slug", "brand", "short_description", "description",
                  "base_price", "concentration", "gender", "top_notes",
                  "heart_notes", "base_notes", "longevity", "sillage"]:
        if field in data:
            setattr(p, field, data[field])
    if "is_featured" in data:
        p.is_featured = bool(data["is_featured"])
    if "is_active" in data:
        p.is_active = bool(data["is_active"])
    if "primary_media_url" in data:
        p.primary_media_id = _upsert_media(data["primary_media_url"])
    if "category_ids" in data:
        _sync_categories(p.id, data["category_ids"])
    if "variants" in data:
        _sync_variants(p, data["variants"])
    db.session.commit()
    return jsonify(_product_dict(p))


@admin_bp.route("/products/<int:product_id>", methods=["DELETE"])
@require_permission("products")
def delete_product(product_id: int):
    p = Product.query.get_or_404(product_id)
    p.is_active = False
    db.session.commit()
    return jsonify({"message": "Product deactivated."})


# ---------------------------------------------------------------------------
# Categories
# ---------------------------------------------------------------------------

def _cat_dict(c: Category) -> dict:
    media = Media.query.get(c.banner_media_id) if c.banner_media_id else None
    return {
        "id": c.id, "name": c.name, "slug": c.slug,
        "description": c.description, "parent_id": c.parent_id,
        "sort_order": c.sort_order, "is_active": c.is_active,
        "nav_type": c.nav_type, "nav_order": c.nav_order,
        "banner_media_url": media.url if media else None,
    }


@admin_bp.route("/categories", methods=["GET"])
@require_permission("categories")
def list_categories():
    cats = Category.query.order_by(Category.sort_order, Category.name).all()
    return jsonify([_cat_dict(c) for c in cats])


@admin_bp.route("/categories", methods=["POST"])
@require_permission("categories")
def create_category():
    data = request.get_json(silent=True) or {}
    if not data.get("name") or not data.get("slug"):
        return jsonify({"error": "name and slug are required."}), 400
    if Category.query.filter_by(slug=data["slug"]).first():
        return jsonify({"error": "Slug already exists."}), 409
    media_id = _upsert_media(data.get("banner_media_url"))
    c = Category(
        name=data["name"], slug=data["slug"],
        description=data.get("description"),
        parent_id=data.get("parent_id"),
        sort_order=int(data.get("sort_order", 0)),
        is_active=bool(data.get("is_active", True)),
        nav_type=data.get("nav_type", "dropdown"),
        nav_order=int(data["nav_order"]) if data.get("nav_order") is not None else 99,
        banner_media_id=media_id,
    )
    db.session.add(c)
    db.session.commit()
    return jsonify(_cat_dict(c)), 201


@admin_bp.route("/categories/<int:cat_id>", methods=["PUT"])
@require_permission("categories")
def update_category(cat_id: int):
    c = Category.query.get_or_404(cat_id)
    data = request.get_json(silent=True) or {}
    for field in ["name", "slug", "description", "parent_id", "sort_order", "nav_type", "nav_order"]:
        if field in data:
            setattr(c, field, data[field])
    if "is_active" in data:
        c.is_active = bool(data["is_active"])
    if "banner_media_url" in data:
        c.banner_media_id = _upsert_media(data["banner_media_url"])
    db.session.commit()
    return jsonify(_cat_dict(c))


@admin_bp.route("/categories/<int:cat_id>", methods=["DELETE"])
@require_permission("categories")
def delete_category(cat_id: int):
    c = Category.query.get_or_404(cat_id)
    c.is_active = False
    db.session.commit()
    return jsonify({"message": "Category deactivated."})


# ---------------------------------------------------------------------------
# Users
# ---------------------------------------------------------------------------

def _user_address_from_order(order: Order | None) -> dict:
    if not order:
        return {
            "address": None,
            "city": None,
            "state": None,
            "pincode": None,
        }
    return {
        "address": order.shipping_address,
        "city": order.shipping_city,
        "state": order.shipping_state,
        "pincode": order.shipping_pincode,
    }


def _user_admin_dict(u: User, orders_count: int = 0, latest_order: Order | None = None) -> dict:
    addr = _user_address_from_order(latest_order)
    name_parts = [p for p in (u.first_name, u.last_name) if p]
    return {
        "id": u.id,
        "email": u.email,
        "first_name": u.first_name,
        "last_name": u.last_name,
        "name": " ".join(name_parts) if name_parts else (latest_order.shipping_name if latest_order else None),
        "phone": u.phone or (latest_order.shipping_phone if latest_order else None),
        "address": addr["address"],
        "city": addr["city"],
        "state": addr["state"],
        "pincode": addr["pincode"],
        "orders_count": orders_count,
        "is_active": u.is_active,
        "is_admin": u.is_admin,
        "admin_permissions": u.admin_permissions or [],
        "email_verified": u.email_verified,
        "created_at": u.created_at.isoformat() if u.created_at else None,
    }


def _user_order_meta(user_ids: list[int]) -> tuple[dict[int, int], dict[int, Order]]:
    if not user_ids:
        return {}, {}
    counts = dict(
        db.session.query(Order.user_id, func.count(Order.id))
        .filter(Order.user_id.in_(user_ids))
        .group_by(Order.user_id)
        .all()
    )
    subq = (
        db.session.query(Order.user_id, func.max(Order.created_at).label("max_created"))
        .filter(Order.user_id.in_(user_ids))
        .group_by(Order.user_id)
        .subquery()
    )
    latest_rows = (
        db.session.query(Order)
        .join(subq, (Order.user_id == subq.c.user_id) & (Order.created_at == subq.c.max_created))
        .all()
    )
    latest = {o.user_id: o for o in latest_rows}
    return counts, latest


@admin_bp.route("/users", methods=["GET"])
@require_permission("users")
def list_users():
    page = max(1, int(request.args.get("page", 1)))
    per_page = min(int(request.args.get("per_page", 20)), 100)
    q = (request.args.get("q") or "").strip()

    query = User.query
    if q:
        like = f"%{q}%"
        query = query.filter(
            User.email.ilike(like)
            | User.first_name.ilike(like)
            | User.last_name.ilike(like)
            | User.phone.ilike(like)
        )
    query = query.order_by(User.created_at.desc())

    total = query.count()
    users = query.offset((page - 1) * per_page).limit(per_page).all()
    user_ids = [u.id for u in users]
    counts, latest = _user_order_meta(user_ids)

    return jsonify({
        "users": [
            _user_admin_dict(u, counts.get(u.id, 0), latest.get(u.id))
            for u in users
        ],
        "pagination": {
            "page": page,
            "per_page": per_page,
            "total": total,
            "pages": max(1, (total + per_page - 1) // per_page),
        },
    })


@admin_bp.route("/users/<int:user_id>/access", methods=["PATCH"])
@require_permission("users")
def update_user_access(user_id: int):
    target = User.query.get_or_404(user_id)
    if target.id == g.user.id:
        return jsonify({"error": "You cannot change your own access."}), 400

    data = request.get_json(silent=True) or {}
    grant_full = bool(data.get("is_admin", False))
    perms = normalize_permissions(data.get("admin_permissions"))

    if grant_full and not g.user.is_admin:
        return jsonify({"error": "Only full admins can grant full admin access."}), 403

    if grant_full:
        target.is_admin = True
        target.admin_permissions = None
    else:
        target.is_admin = False
        target.admin_permissions = perms or None

    db.session.commit()
    counts, latest = _user_order_meta([target.id])
    return jsonify(_user_admin_dict(target, counts.get(target.id, 0), latest.get(target.id)))


@admin_bp.route("/users/<int:user_id>", methods=["DELETE"])
@require_permission("users")
def delete_user(user_id: int):
    target = User.query.get_or_404(user_id)
    if target.id == g.user.id:
        return jsonify({"error": "You cannot delete your own account."}), 400
    if target.is_admin and not g.user.is_admin:
        return jsonify({"error": "Only full admins can delete admin accounts."}), 403

    Order.query.filter_by(user_id=target.id).update({Order.user_id: None})
    db.session.delete(target)
    db.session.commit()
    return jsonify({"message": "User deleted."})


# ---------------------------------------------------------------------------
# Orders
# ---------------------------------------------------------------------------

@admin_bp.route("/orders", methods=["GET"])
@require_permission("orders")
def list_orders():
    page = max(1, int(request.args.get("page", 1)))
    per_page = min(int(request.args.get("per_page", 20)), 100)
    status = request.args.get("status")

    query = Order.query.options(joinedload(Order.items))
    if status:
        query = query.filter_by(status=status)
    query = query.order_by(Order.created_at.desc())

    total = query.count()
    orders = query.offset((page - 1) * per_page).limit(per_page).all()

    def _order_dict(o: Order) -> dict:
        return {
            "id": o.id, "status": o.status,
            "total_amount": float(o.total_amount),
            "shipping_name": o.shipping_name,
            "shipping_city": o.shipping_city,
            "created_at": o.created_at.isoformat() if o.created_at else None,
            "items_count": len(o.items),
        }
    return jsonify({
        "orders": [_order_dict(o) for o in orders],
        "pagination": {"page": page, "per_page": per_page, "total": total,
                       "pages": max(1, (total + per_page - 1) // per_page)},
    })


@admin_bp.route("/orders/<int:order_id>", methods=["PATCH"])
@require_permission("orders")
def update_order_status(order_id: int):
    o = Order.query.get_or_404(order_id)
    data = request.get_json(silent=True) or {}
    allowed = {"pending", "confirmed", "shipped", "delivered", "cancelled"}
    status = data.get("status")
    if status not in allowed:
        return jsonify({"error": f"Status must be one of: {', '.join(allowed)}"}), 400
    old_status = o.status
    o.status = status
    o.status_changed_at = datetime.datetime.now(datetime.timezone.utc)
    o.admin_reminder_count = 0
    o.last_admin_reminder_at = None
    db.session.commit()
    run_in_background(notify_order_status_changed, o.id, old_status, status)
    return jsonify({"id": o.id, "status": o.status})


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _upsert_media(url: str | None) -> int | None:
    if not url:
        return None
    existing = Media.query.filter_by(url=url).first()
    if existing:
        return existing.id
    from app.models.media import MediaType
    media = Media(url=url, media_type=MediaType.IMAGE)
    db.session.add(media)
    db.session.flush()
    return media.id


def _sync_categories(product_id: int, category_ids: list) -> None:
    ProductCategory.query.filter_by(product_id=product_id).delete()
    for cat_id in (category_ids or []):
        db.session.add(ProductCategory(product_id=product_id, category_id=int(cat_id)))


def _sync_variants(product: Product, variants_data: list) -> None:
    """Replace product variants and set base_price to lowest selling price."""
    ProductVariant.query.filter_by(product_id=product.id).delete()

    selling_prices = []
    for idx, raw in enumerate(variants_data or []):
        size_ml = int(raw.get("size_ml", 0))
        if size_ml not in ALLOWED_SIZES_ML:
            continue
        actual = raw.get("actual_price")
        if actual is None or actual == "":
            continue
        actual_f = float(actual)
        if actual_f <= 0:
            continue

        selling_raw = raw.get("selling_price")
        discount_raw = raw.get("discount_percent")
        selling_val = (
            float(selling_raw)
            if selling_raw not in (None, "")
            else None
        )
        discount_val = (
            float(discount_raw)
            if discount_raw not in (None, "")
            else None
        )

        if selling_val is not None and discount_val is not None:
            discount_val = None

        resolved = resolve_selling_price(actual_f, selling_val, discount_val)
        if resolved is not None:
            selling_prices.append(resolved)

        db.session.add(ProductVariant(
            product_id=product.id,
            size_ml=size_ml,
            actual_price=actual_f,
            selling_price=selling_val,
            discount_percent=discount_val,
            sort_order=ALLOWED_SIZES_ML.index(size_ml),
            is_active=True,
        ))

    product.base_price = min(selling_prices) if selling_prices else product.base_price


# ---------------------------------------------------------------------------
# Media Upload (S3)
# ---------------------------------------------------------------------------

_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
_VIDEO_TYPES = {"video/mp4", "video/webm"}
_MAX_IMAGE_BYTES = 15 * 1024 * 1024
_MAX_VIDEO_BYTES = 40 * 1024 * 1024


@admin_bp.route("/upload", methods=["POST"])
@require_auth
def upload_media():
    """Upload an image or hero video to S3 and return its public URL."""
    import os
    import uuid

    import boto3
    from werkzeug.utils import secure_filename

    if not any(user_has_permission(g.user, perm) for perm in ("products", "categories", "dashboard")):
        return jsonify({"error": "Admin access required."}), 403

    if "file" not in request.files:
        return jsonify({"error": "No file provided"}), 400

    file = request.files["file"]
    if not file or not file.filename:
        return jsonify({"error": "Empty file"}), 400

    content_type = file.content_type or ""
    if content_type not in _IMAGE_TYPES and content_type not in _VIDEO_TYPES:
        return jsonify({"error": f"File type {content_type or 'unknown'} not allowed"}), 400

    folder = request.form.get("folder", "products").strip("/") or "products"
    ext = secure_filename(file.filename).rsplit(".", 1)[-1].lower()
    if ext not in {"jpg", "jpeg", "png", "webp", "gif", "mp4", "webm"}:
        ext = "mp4" if content_type in _VIDEO_TYPES else "jpg"
    key = f"{folder}/{uuid.uuid4().hex}.{ext}"

    bucket = os.getenv("AWS_S3_BUCKET", "scentora-media-dev")
    region = os.getenv("AWS_REGION", "ap-south-1")

    try:
        file_bytes = file.read()
        if not file_bytes:
            return jsonify({"error": "Could not read uploaded file."}), 400
        limit = _MAX_VIDEO_BYTES if content_type in _VIDEO_TYPES else _MAX_IMAGE_BYTES
        if len(file_bytes) > limit:
            return jsonify({"error": "File is too large."}), 413

        s3 = boto3.client("s3", region_name=region)
        # Bucket policy grants public read — do not set ACL (often blocked on new buckets).
        s3.put_object(
            Bucket=bucket,
            Key=key,
            Body=file_bytes,
            ContentType=content_type,
        )
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500

    url = f"https://{bucket}.s3.{region}.amazonaws.com/{key}"
    return jsonify({"url": url, "key": key})


# ---------------------------------------------------------------------------
# Website content
# ---------------------------------------------------------------------------

@admin_bp.route("/site", methods=["GET"])
@require_permission("dashboard")
def admin_get_site():
    from app.services.site_content import ensure_site_content, settings_dict, block_dict
    from app.models.testimonial import Testimonial

    settings, blocks = ensure_site_content()
    testimonials = Testimonial.query.order_by(Testimonial.sort_order, Testimonial.id).all()
    return jsonify({
        "settings": settings_dict(settings),
        "blocks": [block_dict(b) for b in blocks],
        "testimonials": [
            {
                "id": t.id,
                "customer_name": t.customer_name,
                "text": t.text,
                "rating": t.rating,
                "is_approved": t.is_approved,
                "sort_order": t.sort_order or 0,
            }
            for t in testimonials
        ],
    })


@admin_bp.route("/settings", methods=["PUT"])
@require_permission("dashboard")
def admin_update_settings():
    from app.services.site_content import ensure_site_content, settings_dict

    data = request.get_json(silent=True) or {}
    row, _ = ensure_site_content()
    for field in (
        "site_name", "tagline", "support_email", "support_phone",
        "currency", "seo_title", "seo_description", "footer_text",
    ):
        if field in data:
            setattr(row, field, (data.get(field) or "").strip() or None)
    if not row.site_name:
        row.site_name = "Balvarri"
    if not row.currency:
        row.currency = "INR"
    db.session.commit()
    return jsonify(settings_dict(row))


@admin_bp.route("/content/<key>", methods=["PUT"])
@require_permission("dashboard")
def admin_update_block(key):
    from app.models.content_block import ContentBlock
    from app.services.site_content import ensure_site_content, block_dict

    ensure_site_content()
    block = ContentBlock.query.filter_by(key=key).first()
    if not block:
        return jsonify({"error": "Section not found."}), 404

    data = request.get_json(silent=True) or {}
    if "title" in data:
        block.title = (data.get("title") or "").strip() or None
    if "subtitle" in data:
        block.subtitle = (data.get("subtitle") or "").strip() or None
    if "body" in data:
        block.body = data.get("body") or None
    if "is_active" in data:
        block.is_active = bool(data.get("is_active"))
    if "extra" in data and isinstance(data.get("extra"), dict):
        merged = dict(block.extra_data or {})
        merged.update(data["extra"])
        block.extra_data = merged
    db.session.commit()
    return jsonify(block_dict(block))


@admin_bp.route("/testimonials", methods=["POST"])
@require_permission("dashboard")
def admin_create_testimonial():
    from app.models.testimonial import Testimonial

    data = request.get_json(silent=True) or {}
    name = (data.get("customer_name") or "").strip()
    text = (data.get("text") or "").strip()
    if not name or not text:
        return jsonify({"error": "Name and review are required."}), 400
    row = Testimonial(
        customer_name=name,
        text=text,
        rating=int(data.get("rating") or 5),
        is_approved=bool(data.get("is_approved", True)),
        sort_order=int(data.get("sort_order") or 0),
    )
    db.session.add(row)
    db.session.commit()
    return jsonify({"id": row.id}), 201


@admin_bp.route("/testimonials/<int:item_id>", methods=["PUT"])
@require_permission("dashboard")
def admin_update_testimonial(item_id):
    from app.models.testimonial import Testimonial

    row = Testimonial.query.get_or_404(item_id)
    data = request.get_json(silent=True) or {}
    if "customer_name" in data:
        row.customer_name = (data.get("customer_name") or "").strip() or row.customer_name
    if "text" in data:
        row.text = (data.get("text") or "").strip() or row.text
    if "rating" in data:
        row.rating = int(data.get("rating") or 5)
    if "is_approved" in data:
        row.is_approved = bool(data.get("is_approved"))
    if "sort_order" in data:
        row.sort_order = int(data.get("sort_order") or 0)
    db.session.commit()
    return jsonify({"ok": True})


@admin_bp.route("/testimonials/<int:item_id>", methods=["DELETE"])
@require_permission("dashboard")
def admin_delete_testimonial(item_id):
    from app.models.testimonial import Testimonial

    row = Testimonial.query.get_or_404(item_id)
    db.session.delete(row)
    db.session.commit()
    return jsonify({"ok": True})
