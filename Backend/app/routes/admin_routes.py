"""Admin CRUD routes - products, categories, orders, stats."""

from flask import Blueprint, jsonify, request

from core.extension import db
from app.models.product import Product
from app.models.category import Category
from app.models.media import Media
from app.models.product_category import ProductCategory
from app.models.order import Order, OrderItem
from app.models.user import User
from app.routes.auth_routes import require_admin

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


# ---------------------------------------------------------------------------
# Dashboard stats
# ---------------------------------------------------------------------------

@admin_bp.route("/stats", methods=["GET"])
@require_admin
def stats():
    return jsonify({
        "products": Product.query.filter_by(is_active=True).count(),
        "categories": Category.query.filter_by(is_active=True).count(),
        "orders": Order.query.count(),
        "users": User.query.filter_by(is_active=True, is_admin=False).count(),
        "pending_orders": Order.query.filter_by(status="pending").count(),
    })


# ---------------------------------------------------------------------------
# Products
# ---------------------------------------------------------------------------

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
    }


@admin_bp.route("/products", methods=["GET"])
@require_admin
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
@require_admin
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
    db.session.commit()
    return jsonify(_product_dict(p)), 201


@admin_bp.route("/products/<int:product_id>", methods=["PUT"])
@require_admin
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
    db.session.commit()
    return jsonify(_product_dict(p))


@admin_bp.route("/products/<int:product_id>", methods=["DELETE"])
@require_admin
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
@require_admin
def list_categories():
    cats = Category.query.order_by(Category.sort_order, Category.name).all()
    return jsonify([_cat_dict(c) for c in cats])


@admin_bp.route("/categories", methods=["POST"])
@require_admin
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
@require_admin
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
@require_admin
def delete_category(cat_id: int):
    c = Category.query.get_or_404(cat_id)
    c.is_active = False
    db.session.commit()
    return jsonify({"message": "Category deactivated."})


# ---------------------------------------------------------------------------
# Orders
# ---------------------------------------------------------------------------

@admin_bp.route("/orders", methods=["GET"])
@require_admin
def list_orders():
    page = max(1, int(request.args.get("page", 1)))
    per_page = min(int(request.args.get("per_page", 20)), 100)
    status = request.args.get("status")

    query = Order.query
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
@require_admin
def update_order_status(order_id: int):
    o = Order.query.get_or_404(order_id)
    data = request.get_json(silent=True) or {}
    allowed = {"pending", "confirmed", "shipped", "delivered", "cancelled"}
    status = data.get("status")
    if status not in allowed:
        return jsonify({"error": f"Status must be one of: {', '.join(allowed)}"}), 400
    o.status = status
    db.session.commit()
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


# ---------------------------------------------------------------------------
# Media Upload (S3)
# ---------------------------------------------------------------------------

@admin_bp.route("/upload", methods=["POST"])
@require_admin
def upload_media():
    """Upload an image to S3 and return its public URL."""
    import os, uuid, boto3
    from werkzeug.utils import secure_filename

    if "file" not in request.files:
        return jsonify({"error": "No file provided"}), 400

    file = request.files["file"]
    if not file or not file.filename:
        return jsonify({"error": "Empty file"}), 400

    allowed_types = {"image/jpeg", "image/png", "image/webp", "image/gif"}
    if file.content_type not in allowed_types:
        return jsonify({"error": f"File type {file.content_type} not allowed"}), 400

    folder = request.form.get("folder", "products").strip("/")
    ext = secure_filename(file.filename).rsplit(".", 1)[-1].lower()
    key = f"{folder}/{uuid.uuid4().hex}.{ext}"

    bucket = os.getenv("AWS_S3_BUCKET", "scentora-media-dev")
    region = os.getenv("AWS_REGION", "ap-south-1")

    try:
        s3 = boto3.client("s3", region_name=region)
        try:
            s3.upload_fileobj(
                file.stream, bucket, key,
                ExtraArgs={"ContentType": file.content_type, "ACL": "public-read"}
            )
        except Exception:
            file.stream.seek(0)
            s3.upload_fileobj(
                file.stream, bucket, key,
                ExtraArgs={"ContentType": file.content_type}
            )
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500

    url = f"https://{bucket}.s3.{region}.amazonaws.com/{key}"
    return jsonify({"url": url, "key": key})
