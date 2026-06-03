"""Catalog API routes - categories, products, testimonials, newsletter."""

import re
from flask import Blueprint, jsonify, request
from sqlalchemy import distinct

from core.extension import db
from app.models.category import Category
from app.models.product import Product
from app.models.product_category import ProductCategory
from app.models.media import Media
from app.models.testimonial import Testimonial
from app.models.newsletter_subscriber import NewsletterSubscriber

catalog_bp = Blueprint("catalog", __name__, url_prefix="/api")


# ---------------------------------------------------------------------------
# Serializers
# ---------------------------------------------------------------------------

def _media(media_id):
    if not media_id:
        return None
    media = Media.query.get(media_id)
    if not media:
        return None
    return {
        "id": media.id,
        "url": media.url,
        "alt_text": media.alt_text,
        "media_type": media.media_type.value,
    }


def _category(cat, include_children=False):
    result = {
        "id": cat.id,
        "name": cat.name,
        "slug": cat.slug,
        "description": cat.description,
        "sort_order": cat.sort_order,
        "banner_media": _media(cat.banner_media_id),
    }
    if include_children:
        children = (
            Category.query
            .filter_by(parent_id=cat.id, is_active=True)
            .order_by(Category.sort_order)
            .all()
        )
        result["subcategories"] = [_category(c) for c in children]
    return result


def _product(p):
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
        "primary_media": _media(p.primary_media_id),
    }


def _paginate(query, page, per_page):
    total = query.count()
    items = query.offset((page - 1) * per_page).limit(per_page).all()
    return items, {
        "page": page,
        "per_page": per_page,
        "total": total,
        "pages": max(1, (total + per_page - 1) // per_page),
    }


# ---------------------------------------------------------------------------
# Category routes
# ---------------------------------------------------------------------------

@catalog_bp.route("/categories", methods=["GET"])
def list_categories():
    """List all top-level active categories."""
    include_children = request.args.get("include_children", "false").lower() == "true"
    cats = (
        Category.query
        .filter_by(parent_id=None, is_active=True)
        .order_by(Category.sort_order)
        .all()
    )
    return jsonify([_category(c, include_children=include_children) for c in cats])


@catalog_bp.route("/categories/<slug>", methods=["GET"])
def get_category(slug):
    """Get a single category with its subcategories."""
    cat = Category.query.filter_by(slug=slug, is_active=True).first_or_404()
    return jsonify(_category(cat, include_children=True))


@catalog_bp.route("/categories/<slug>/products", methods=["GET"])
def get_category_products(slug):
    """Products in a category (+ its subcategories), paginated."""
    cat = Category.query.filter_by(slug=slug, is_active=True).first_or_404()

    page = max(1, int(request.args.get("page", 1)))
    per_page = min(int(request.args.get("per_page", 20)), 100)

    # Include subcategory IDs so a top-level category shows all child products
    sub_ids = [c.id for c in Category.query.filter_by(parent_id=cat.id, is_active=True).all()]
    category_ids = [cat.id] + sub_ids

    query = (
        db.session.query(Product)
        .join(ProductCategory, Product.id == ProductCategory.product_id)
        .filter(
            ProductCategory.category_id.in_(category_ids),
            Product.is_active.is_(True),
        )
        .distinct()
    )

    products, pagination = _paginate(query, page, per_page)
    return jsonify({
        "category": _category(cat, include_children=True),
        "products": [_product(p) for p in products],
        "pagination": pagination,
    })


# ---------------------------------------------------------------------------
# Product routes
# ---------------------------------------------------------------------------

@catalog_bp.route("/products", methods=["GET"])
def list_products():
    """All active products with full server-side filtering and search."""
    page         = max(1, int(request.args.get("page", 1)))
    per_page     = min(int(request.args.get("per_page", 20)), 100)
    category_slug = request.args.get("category")
    featured_only = request.args.get("featured", "false").lower() == "true"
    sort_by      = request.args.get("sort", "name")
    concentration = request.args.get("concentration")
    gender       = request.args.get("gender")
    brand        = request.args.get("brand")
    q            = (request.args.get("q") or "").strip()
    price_min    = request.args.get("price_min")
    price_max    = request.args.get("price_max")

    query = Product.query.filter_by(is_active=True)

    # Full-text search across name, brand, description, notes
    if q:
        like = f"%{q}%"
        query = query.filter(
            Product.name.ilike(like)
            | Product.brand.ilike(like)
            | Product.short_description.ilike(like)
            | Product.top_notes.ilike(like)
            | Product.heart_notes.ilike(like)
            | Product.base_notes.ilike(like)
        )

    if featured_only:
        query = query.filter_by(is_featured=True)

    if concentration:
        query = query.filter(Product.concentration.ilike(concentration))

    if gender and gender.lower() not in ("unisex", "all"):
        query = query.filter(
            Product.gender.ilike(gender) | Product.gender.ilike("Unisex")
        )

    if brand:
        query = query.filter(Product.brand.ilike(f"%{brand}%"))

    if price_min:
        try:
            query = query.filter(Product.base_price >= float(price_min))
        except ValueError:
            pass

    if price_max:
        try:
            query = query.filter(Product.base_price <= float(price_max))
        except ValueError:
            pass

    if category_slug:
        cat = Category.query.filter_by(slug=category_slug, is_active=True).first()
        if cat:
            sub_ids = [c.id for c in Category.query.filter_by(parent_id=cat.id, is_active=True).all()]
            cat_ids = [cat.id] + sub_ids
            query = (
                query
                .join(ProductCategory, Product.id == ProductCategory.product_id)
                .filter(ProductCategory.category_id.in_(cat_ids))
                .distinct()
            )

    if sort_by == "price_asc":
        query = query.order_by(Product.base_price.asc().nulls_last())
    elif sort_by == "price_desc":
        query = query.order_by(Product.base_price.desc().nulls_last())
    elif sort_by == "popular":
        query = query.order_by(Product.is_featured.desc(), Product.name)
    else:
        query = query.order_by(Product.name)

    products, pagination = _paginate(query, page, per_page)
    return jsonify({
        "products": [_product(p) for p in products],
        "pagination": pagination,
    })


@catalog_bp.route("/products/filters", methods=["GET"])
def get_product_filters():
    """Available filter values: concentrations, genders, brands and price range."""
    from sqlalchemy import func as sa_func

    concentrations = [
        r[0] for r in
        db.session.query(Product.concentration)
        .filter(Product.is_active.is_(True), Product.concentration.isnot(None))
        .distinct().order_by(Product.concentration).all()
    ]
    genders = [
        r[0] for r in
        db.session.query(Product.gender)
        .filter(Product.is_active.is_(True), Product.gender.isnot(None))
        .distinct().order_by(Product.gender).all()
    ]
    brands = [
        r[0] for r in
        db.session.query(Product.brand)
        .filter(Product.is_active.is_(True), Product.brand.isnot(None))
        .distinct().order_by(Product.brand).all()
        if r[0]
    ]
    price_row = db.session.query(
        sa_func.min(Product.base_price),
        sa_func.max(Product.base_price),
    ).filter(Product.is_active.is_(True), Product.base_price.isnot(None)).first()

    return jsonify({
        "concentrations": concentrations,
        "genders": genders,
        "brands": brands,
        "price_min": float(price_row[0]) if price_row and price_row[0] else 0,
        "price_max": float(price_row[1]) if price_row and price_row[1] else 100000,
    })


@catalog_bp.route("/products/<slug>", methods=["GET"])
def get_product(slug):
    """Single product detail by slug, with its categories."""
    p = Product.query.filter_by(slug=slug, is_active=True).first_or_404()
    cats = (
        db.session.query(Category)
        .join(ProductCategory, Category.id == ProductCategory.category_id)
        .filter(ProductCategory.product_id == p.id, Category.is_active.is_(True))
        .all()
    )
    result = _product(p)
    result["categories"] = [_category(c) for c in cats]
    return jsonify(result)


# ---------------------------------------------------------------------------
# Testimonials
# ---------------------------------------------------------------------------

@catalog_bp.route("/testimonials", methods=["GET"])
def list_testimonials():
    """Approved testimonials, ordered by sort_order."""
    testimonials = (
        Testimonial.query
        .filter_by(is_approved=True)
        .order_by(Testimonial.sort_order)
        .all()
    )
    return jsonify([
        {
            "id": t.id,
            "customer_name": t.customer_name,
            "text": t.text,
            "rating": t.rating,
        }
        for t in testimonials
    ])


# ---------------------------------------------------------------------------
# Newsletter
# ---------------------------------------------------------------------------

@catalog_bp.route("/newsletter/subscribe", methods=["POST"])
def newsletter_subscribe():
    """Subscribe an email to the newsletter."""
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()

    if not email or not re.match(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        return jsonify({"error": "Invalid email address."}), 400

    existing = NewsletterSubscriber.query.filter_by(email=email).first()
    if existing:
        # Treat as success so we don't leak whether the email is registered
        return jsonify({"message": "Subscribed successfully."}), 200

    subscriber = NewsletterSubscriber(email=email)
    db.session.add(subscriber)
    db.session.commit()
    return jsonify({"message": "Subscribed successfully."}), 201


# ---------------------------------------------------------------------------
# Navigation (dynamic header mega-menu)
# ---------------------------------------------------------------------------

@catalog_bp.route("/nav", methods=["GET"])
def get_navigation():
    """Return header navigation structure from top-level categories."""
    sections = (
        Category.query
        .filter(Category.parent_id.is_(None), Category.is_active.is_(True))
        .filter(Category.nav_type != "hidden")
        .order_by(Category.nav_order.nullslast(), Category.sort_order)
        .all()
    )

    result = []
    for section in sections:
        nav_type = section.nav_type or "dropdown"
        children = (
            Category.query
            .filter_by(parent_id=section.id, is_active=True)
            .order_by(Category.sort_order)
            .all()
        )

        section_dict = {
            "id": section.id,
            "name": section.name,
            "slug": section.slug,
            "nav_type": nav_type,
            "children": [
                {"id": c.id, "name": c.name, "slug": c.slug}
                for c in children
            ],
        }

        if nav_type == "brands":
            brands = [
                r[0] for r in
                db.session.query(Product.brand)
                .filter(Product.is_active.is_(True), Product.brand.isnot(None))
                .distinct()
                .order_by(Product.brand)
                .all()
                if r[0]
            ]
            section_dict["brands"] = brands

        result.append(section_dict)

    return jsonify({"sections": result})


@catalog_bp.route("/brands", methods=["GET"])
def list_brands():
    """Distinct product brands, alphabetically sorted."""
    brands = [
        r[0] for r in
        db.session.query(Product.brand)
        .filter(Product.is_active.is_(True), Product.brand.isnot(None))
        .distinct()
        .order_by(Product.brand)
        .all()
        if r[0]
    ]
    return jsonify({"brands": brands})
