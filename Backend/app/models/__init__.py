"""Import models so Alembic can detect them."""
from app.models.media import Media
from app.models.site_settings import SiteSettings
from app.models.content_block import ContentBlock
from app.models.category import Category
from app.models.product import Product
from app.models.product_variant import ProductVariant
from app.models.product_category import ProductCategory
from app.models.testimonial import Testimonial
from app.models.newsletter_subscriber import NewsletterSubscriber
from app.models.promo_lead import PromoLead
from app.models.user import User
from app.models.email_otp import EmailOtp
from app.models.order import Order, OrderItem
from app.models.cart_item import CartItem

__all__ = [
    "Media", "SiteSettings", "ContentBlock",
    "Category", "Product", "ProductVariant", "ProductCategory",
    "Testimonial", "NewsletterSubscriber", "PromoLead",
    "User", "EmailOtp", "Order", "OrderItem", "CartItem",
]
