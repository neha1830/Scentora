#!/usr/bin/env python3
"""
Seed categories and products for the shop.
Run: python -m Backend.scripts.seed_catalog
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app import create_app
from app.models.category import Category
from app.models.product import Product
from app.models.product_category import ProductCategory
from app.models.testimonial import Testimonial
from core.extension import db

CATEGORIES = [
    {"name": "Women",     "slug": "women",     "sort_order": 0},
    {"name": "Men",       "slug": "men",        "sort_order": 1},
    {"name": "Unisex",    "slug": "unisex",     "sort_order": 2},
    {"name": "Gift Sets", "slug": "gift-sets",  "sort_order": 3},
]

TESTIMONIALS = [
    {"customer_name": "Aisha K.",    "text": "Absolutely divine. The longevity is incredible and the scent is pure luxury.",            "rating": 5, "sort_order": 0, "is_approved": True},
    {"customer_name": "James M.",    "text": "Best perfume I have ever owned. The attention to detail is remarkable.",                   "rating": 5, "sort_order": 1, "is_approved": True},
    {"customer_name": "Sophie L.",   "text": "Elegant, sophisticated, and unforgettable. Scentora never disappoints.",                  "rating": 5, "sort_order": 2, "is_approved": True},
    {"customer_name": "Riya P.",     "text": "Midnight Oud is my signature scent now. I get compliments every single day.",             "rating": 5, "sort_order": 3, "is_approved": True},
    {"customer_name": "Arjun S.",    "text": "The packaging is as beautiful as the fragrance inside. A true luxury experience.",        "rating": 5, "sort_order": 4, "is_approved": True},
    {"customer_name": "Emma R.",     "text": "Velvet Rose is exactly as the name suggests — soft, feminine, and long lasting.",         "rating": 5, "sort_order": 5, "is_approved": True},
]

PRODUCTS = [
    {
        "name": "Midnight Oud",
        "slug": "midnight-oud",
        "brand": "Scentora",
        "short_description": "A deep oriental journey through smoky oud and warm amber.",
        "base_price": 12900,
        "concentration": "EDP",
        "gender": "Unisex",
        "top_notes": "Saffron, Bergamot",
        "heart_notes": "Oud, Rose",
        "base_notes": "Amber, Musk, Sandalwood",
        "longevity": "12+ hours",
        "sillage": "Intense",
        "is_featured": True,
        "categories": ["men", "unisex"],
    },
    {
        "name": "Velvet Rose",
        "slug": "velvet-rose",
        "brand": "Scentora",
        "short_description": "Romantic Bulgarian rose with a velvety musk finish.",
        "base_price": 14900,
        "concentration": "EDP",
        "gender": "Women",
        "top_notes": "Raspberry, Lychee",
        "heart_notes": "Bulgarian Rose, Peony",
        "base_notes": "White Musk, Cashmere",
        "longevity": "10+ hours",
        "sillage": "Moderate",
        "is_featured": True,
        "categories": ["women"],
    },
    {
        "name": "Amber Nights",
        "slug": "amber-nights",
        "brand": "Scentora",
        "short_description": "Warm golden amber kissed by vanilla and cedar.",
        "base_price": 11900,
        "concentration": "EDP",
        "gender": "Unisex",
        "top_notes": "Mandarin, Cardamom",
        "heart_notes": "Amber, Jasmine",
        "base_notes": "Vanilla, Cedar, Vetiver",
        "longevity": "10+ hours",
        "sillage": "Moderate",
        "is_featured": True,
        "categories": ["unisex", "women"],
    },
    {
        "name": "Saffron Silk",
        "slug": "saffron-silk",
        "brand": "Scentora",
        "short_description": "Precious saffron on a silky accord of incense and leather.",
        "base_price": 13900,
        "concentration": "EDP",
        "gender": "Men",
        "top_notes": "Saffron, Ginger",
        "heart_notes": "Leather, Incense",
        "base_notes": "Dark Amber, Musk",
        "longevity": "12+ hours",
        "sillage": "Intense",
        "is_featured": False,
        "categories": ["men"],
    },
    {
        "name": "Oud Royale Gift Set",
        "slug": "oud-royale-gift-set",
        "brand": "Scentora",
        "short_description": "Our bestselling Midnight Oud in an elegant gift box with travel spray.",
        "base_price": 19900,
        "concentration": "Gift Set",
        "gender": "Unisex",
        "top_notes": "Saffron, Bergamot",
        "heart_notes": "Oud, Rose",
        "base_notes": "Amber, Musk",
        "longevity": "12+ hours",
        "sillage": "Intense",
        "is_featured": False,
        "categories": ["gift-sets"],
    },
    {
        "name": "White Jasmine",
        "slug": "white-jasmine",
        "brand": "Scentora",
        "short_description": "Delicate white jasmine entwined with sheer musk and iris.",
        "base_price": 10900,
        "concentration": "EDT",
        "gender": "Women",
        "top_notes": "Green Leaves, Pear",
        "heart_notes": "White Jasmine, Iris",
        "base_notes": "White Musk, Cedarwood",
        "longevity": "6+ hours",
        "sillage": "Light",
        "is_featured": False,
        "categories": ["women"],
    },
]


def seed():
    app = create_app()
    with app.app_context():
        # Categories
        cat_map = {}
        for c in CATEGORIES:
            existing = Category.query.filter_by(slug=c["slug"]).first()
            if not existing:
                cat = Category(**c)
                db.session.add(cat)
                db.session.flush()
                cat_map[c["slug"]] = cat
                print(f"  Added category: {c['name']}")
            else:
                cat_map[c["slug"]] = existing
                print(f"  Skipped (exists): {c['name']}")

        # Products
        for p_data in PRODUCTS:
            category_slugs = p_data.pop("categories")
            existing = Product.query.filter_by(slug=p_data["slug"]).first()
            if not existing:
                product = Product(**p_data)
                db.session.add(product)
                db.session.flush()
                for slug in category_slugs:
                    if slug in cat_map:
                        db.session.add(ProductCategory(
                            product_id=product.id,
                            category_id=cat_map[slug].id,
                        ))
                print(f"  Added product: {p_data['name']}")
            else:
                print(f"  Skipped (exists): {p_data['name']}")

        # Testimonials
        for t_data in TESTIMONIALS:
            existing = Testimonial.query.filter_by(customer_name=t_data["customer_name"]).first()
            if not existing:
                db.session.add(Testimonial(**t_data))
                print(f"  Added testimonial: {t_data['customer_name']}")
            else:
                print(f"  Skipped (exists): {t_data['customer_name']}")

        db.session.commit()
        print("Seed complete.")


if __name__ == "__main__":
    seed()
