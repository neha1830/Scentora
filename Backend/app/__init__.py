"""Application factory."""
from flask import Flask, request
from flask_cors import CORS

from core.config import Config
from core.extension import db, migrate, BACKEND_DIR

# Import models so they register with db.metadata (needed for migrations)
import app.models  # noqa: F401
from app.routes.content_routes import content_bp
from app.routes.catalog_routes import catalog_bp
from app.routes.auth_routes import auth_bp
from app.routes.admin_routes import admin_bp
from app.routes.order_routes import order_bp
from app.routes.cart_routes import cart_bp


def create_app(config_class=Config):
    """Create and configure the Flask app."""
    app = Flask(__name__)
    app.config.from_object(config_class)

    CORS(app, origins=config_class.CORS_ORIGINS)

    db.init_app(app)
    migrate.init_app(app, db, directory=str(BACKEND_DIR / "migrations"))

    app.register_blueprint(content_bp)
    app.register_blueprint(catalog_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(order_bp)
    app.register_blueprint(cart_bp)

    @app.after_request
    def add_cache_headers(response):
        if request.method != "GET" or response.status_code != 200:
            return response
        path = request.path
        if path in ("/api/nav", "/api/products/filters", "/api/brands", "/api/testimonials"):
            response.cache_control.public = True
            response.cache_control.max_age = 300
        elif path == "/api/categories" and "include_children" not in request.args:
            response.cache_control.public = True
            response.cache_control.max_age = 300
        return response

    return app
