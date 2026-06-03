"""Auth routes - register, login, profile."""

import re
import jwt
import datetime
from functools import wraps

from flask import Blueprint, jsonify, request, current_app, g

from core.extension import db
from app.models.user import User

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

_EMAIL_RE = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")


# JWT helpers

def _make_token(user: User) -> str:
    payload = {
        "sub": str(user.id),
        "is_admin": user.is_admin,
        "exp": datetime.datetime.utcnow() + datetime.timedelta(days=30),
    }
    return jwt.encode(payload, current_app.config["SECRET_KEY"], algorithm="HS256")


def _decode_token(token: str) -> dict:
    return jwt.decode(token, current_app.config["SECRET_KEY"], algorithms=["HS256"])


def require_auth(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return jsonify({"error": "Missing or invalid Authorization header."}), 401
        token = auth_header[7:]
        try:
            payload = _decode_token(token)
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Token expired."}), 401
        except jwt.InvalidTokenError:
            return jsonify({"error": "Invalid token."}), 401
        user = User.query.filter_by(id=int(payload["sub"])).first()
        if not user or not user.is_active:
            return jsonify({"error": "User not found."}), 401
        g.user = user
        return f(*args, **kwargs)
    return decorated


def require_admin(f):
    @wraps(f)
    @require_auth
    def decorated(*args, **kwargs):
        if not g.user.is_admin:
            return jsonify({"error": "Admin access required."}), 403
        return f(*args, **kwargs)
    return decorated


@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    first_name = (data.get("first_name") or "").strip()
    last_name = (data.get("last_name") or "").strip()

    if not _EMAIL_RE.match(email):
        return jsonify({"error": "Invalid email address."}), 400
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters."}), 400
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "An account with this email already exists."}), 409

    user = User(email=email, first_name=first_name or None, last_name=last_name or None)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()

    return jsonify({"token": _make_token(user), "user": user.to_dict()}), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    user = User.query.filter_by(email=email, is_active=True).first()
    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid email or password."}), 401

    return jsonify({"token": _make_token(user), "user": user.to_dict()})


@auth_bp.route("/me", methods=["GET"])
@require_auth
def me():
    return jsonify(g.user.to_dict())


@auth_bp.route("/me", methods=["PATCH"])
@require_auth
def update_profile():
    data = request.get_json(silent=True) or {}
    if "first_name" in data:
        g.user.first_name = (data["first_name"] or "").strip() or None
    if "last_name" in data:
        g.user.last_name = (data["last_name"] or "").strip() or None
    if "phone" in data:
        g.user.phone = (data["phone"] or "").strip() or None
    if "password" in data:
        if len(data["password"]) < 8:
            return jsonify({"error": "Password must be at least 8 characters."}), 400
        g.user.set_password(data["password"])
    db.session.commit()
    return jsonify(g.user.to_dict())
