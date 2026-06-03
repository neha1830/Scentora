"""Seed navigation categories.

Sets up (or updates) the top-level header nav sections and moves the original
Women / Men / Unisex / Gift Sets categories under the 'Collections' section.

Run once after seed_catalog.py:
    cd Backend && python scripts/seed_nav.py
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from app import create_app
from core.extension import db
from app.models.category import Category

app = create_app()

NAV_SECTIONS = [
    {
        "name": "Collections",
        "slug": "collections",
        "nav_type": "dropdown",
        "nav_order": 1,
        "sort_order": 1,
        "description": "Browse by fragrance collection",
    },
    {
        "name": "Designer Perfumes",
        "slug": "designer-perfumes",
        "nav_type": "brands",
        "nav_order": 2,
        "sort_order": 2,
        "description": "Luxury designer fragrances from the world's top houses",
    },
    {
        "name": "Home Fragrance",
        "slug": "home-fragrance",
        "nav_type": "dropdown",
        "nav_order": 3,
        "sort_order": 3,
        "description": "Fill every room with beautiful scent",
    },
    {
        "name": "Bath & Body Care",
        "slug": "bath-body-care",
        "nav_type": "dropdown",
        "nav_order": 4,
        "sort_order": 4,
        "description": "Luxurious body care infused with fragrance",
    },
    {
        "name": "Miniatures",
        "slug": "miniatures",
        "nav_type": "dropdown",
        "nav_order": 5,
        "sort_order": 5,
        "description": "Travel-size and miniature fragrance sets",
    },
]

# Children to add under their parent section
SECTION_CHILDREN = {
    "collections": [
        {"name": "Shop for Women", "slug": "women", "sort_order": 1},
        {"name": "Shop for Men",   "slug": "men",   "sort_order": 2},
        {"name": "Unisex",         "slug": "unisex", "sort_order": 3},
        {"name": "Gift Sets",      "slug": "gift-sets", "sort_order": 4},
    ],
    "home-fragrance": [
        {"name": "Diffusers",    "slug": "diffusers",     "sort_order": 1},
        {"name": "Candles",      "slug": "candles",       "sort_order": 2},
        {"name": "Room Sprays",  "slug": "room-sprays",   "sort_order": 3},
        {"name": "Incense",      "slug": "incense",       "sort_order": 4},
    ],
    "bath-body-care": [
        {"name": "Body Lotions",  "slug": "body-lotions",  "sort_order": 1},
        {"name": "Shower Gels",   "slug": "shower-gels",   "sort_order": 2},
        {"name": "Body Scrubs",   "slug": "body-scrubs",   "sort_order": 3},
        {"name": "Soap Bars",     "slug": "soap-bars",     "sort_order": 4},
    ],
    "miniatures": [
        {"name": "Discovery Sets",   "slug": "discovery-sets",  "sort_order": 1},
        {"name": "Travel Sprays",    "slug": "travel-sprays",   "sort_order": 2},
        {"name": "Sample Vials",     "slug": "sample-vials",    "sort_order": 3},
    ],
}

with app.app_context():
    # 1. Upsert top-level nav sections
    section_map = {}
    for sec in NAV_SECTIONS:
        cat = Category.query.filter_by(slug=sec["slug"]).first()
        if cat:
            cat.name = sec["name"]
            cat.nav_type = sec["nav_type"]
            cat.nav_order = sec["nav_order"]
            cat.sort_order = sec["sort_order"]
            cat.description = sec.get("description")
            cat.parent_id = None
        else:
            cat = Category(
                name=sec["name"],
                slug=sec["slug"],
                nav_type=sec["nav_type"],
                nav_order=sec["nav_order"],
                sort_order=sec["sort_order"],
                description=sec.get("description"),
            )
            db.session.add(cat)
        db.session.flush()
        section_map[sec["slug"]] = cat
        print(f"  nav section: {cat.name} (nav_type={cat.nav_type})")

    # 2. Upsert children under each section
    for parent_slug, children in SECTION_CHILDREN.items():
        parent = section_map.get(parent_slug)
        if not parent:
            continue
        for child_data in children:
            child = Category.query.filter_by(slug=child_data["slug"]).first()
            if child:
                child.name = child_data["name"]
                child.parent_id = parent.id
                child.sort_order = child_data["sort_order"]
                child.nav_type = "hidden"
            else:
                child = Category(
                    name=child_data["name"],
                    slug=child_data["slug"],
                    parent_id=parent.id,
                    sort_order=child_data["sort_order"],
                    nav_type="hidden",
                )
                db.session.add(child)
            print(f"    child: {child.name} -> parent: {parent.name}")

    db.session.commit()
    print("\nNavigation categories seeded successfully.")
