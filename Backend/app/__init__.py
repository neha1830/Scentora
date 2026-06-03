"""Application factory."""
from flask import Flask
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


def create_app(config_class=Config):
    """Create and configure the Flask app."""
    app = Flask(__name__)
    app.config.from_object(config_class)

    CORS(app, origins=["http://localhost:5173", "http://127.0.0.1:5173"])

    db.init_app(app)
    migrate.init_app(app, db, directory=str(BACKEND_DIR / "migrations"))

    app.register_blueprint(content_bp)
    app.register_blueprint(catalog_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(order_bp)

    return app
