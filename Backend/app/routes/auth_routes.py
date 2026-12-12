"""Auth routes - register, login, profile, email verification."""

import re
import secrets
import hashlib
import hmac
import jwt
import datetime
from functools import wraps

from flask import Blueprint, jsonify, request, current_app, g

from core.extension import db
from app.models.user import User
from app.models.email_otp import EmailOtp
from app.models.order import Order
from app.utils.permissions import user_has_admin_access, user_has_permission
from app.utils.email_service import send_verification_otp, send_login_otp
from app.utils.async_tasks import run_in_background

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

_EMAIL_RE = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")
_PHONE_RE = re.compile(r"^\+?[\d\s\-()]{7,20}$")


def _utcnow() -> datetime.datetime:
    return datetime.datetime.now(datetime.timezone.utc)


def _as_utc(dt: datetime.datetime) -> datetime.datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=datetime.timezone.utc)
    return dt.astimezone(datetime.timezone.utc)


def _hash_otp(email: str, otp: str) -> str:
    secret = current_app.config["SECRET_KEY"].encode()
    return hmac.new(secret, f"{email}:{otp}".encode(), hashlib.sha256).hexdigest()


def _check_otp(email: str, otp: str, otp_hash: str) -> bool:
    return hmac.compare_digest(_hash_otp(email, otp), otp_hash)


def _issue_email_otp(email: str, send_fn, too_many_message: str):
    recent = (
        EmailOtp.query.filter_by(email=email)
        .filter(EmailOtp.created_at >= _utcnow() - datetime.timedelta(hours=1))
        .count()
    )
    if recent >= 5:
        return jsonify({"error": too_many_message}), 429

    otp = f"{secrets.randbelow(1_000_000):06d}"
    EmailOtp.query.filter_by(email=email).delete()
    db.session.add(EmailOtp(
        email=email,
        otp_hash=_hash_otp(email, otp),
        expires_at=_utcnow() + datetime.timedelta(minutes=10),
    ))
    db.session.commit()
    if current_app.debug:
        current_app.logger.warning("DEV OTP for %s: %s", email, otp)
    run_in_background(send_fn, email, otp)
    return None


def _consume_email_otp(email: str, otp: str):
    record = (
        EmailOtp.query.filter_by(email=email)
        .order_by(EmailOtp.created_at.desc())
        .first()
    )
    if not record:
        return None, "Verification code expired. Request a new one."
    if _as_utc(record.expires_at) < _utcnow():
        return None, "Verification code expired. Request a new one."
    if not _check_otp(email, otp, record.otp_hash):
        return None, "Invalid verification code."

    EmailOtp.query.filter_by(email=email).delete()
    db.session.commit()
    return record, None


def _last_shipping_for_user(user_id: int) -> dict | None:
    try:
        order = (
            Order.query.filter_by(user_id=user_id)
            .filter(Order.shipping_address.isnot(None))
            .order_by(Order.created_at.desc())
            .first()
        )
    except Exception:
        db.session.rollback()
        return None
    if not order:
        return None
    return {
        "name": order.shipping_name or "",
        "phone": order.shipping_phone or "",
        "address": order.shipping_address or "",
        "city": order.shipping_city or "",
        "state": order.shipping_state or "",
        "pincode": order.shipping_pincode or "",
    }


def _mask_email(email: str) -> str:
    local, _, domain = email.partition("@")
    domain_name, dot, suffix = domain.partition(".")
    masked_local = local[:1] + "*" * max(len(local) - 1, 0)
    masked_domain = domain_name[:1] + "*" * max(len(domain_name) - 1, 0)
    return f"{masked_local}@{masked_domain}{dot}{suffix}" if domain else masked_local


# JWT helpers

def _make_token(user: User) -> str:
    payload = {
        "sub": str(user.id),
        "is_admin": user.is_admin,
        "admin_permissions": user.admin_permissions or [],
        "exp": _utcnow() + datetime.timedelta(days=30),
    }
    return jwt.encode(payload, current_app.config["SECRET_KEY"], algorithm="HS256")


def _make_email_verification_token(email: str) -> str:
    payload = {
        "email": email,
        "purpose": "email_verify",
        "exp": _utcnow() + datetime.timedelta(minutes=30),
    }
    return jwt.encode(payload, current_app.config["SECRET_KEY"], algorithm="HS256")


def _decode_token(token: str) -> dict:
    return jwt.decode(token, current_app.config["SECRET_KEY"], algorithms=["HS256"])


def _verify_email_token(token: str, email: str) -> bool:
    try:
        payload = _decode_token(token)
    except jwt.InvalidTokenError:
        return False
    return payload.get("purpose") == "email_verify" and payload.get("email") == email.lower()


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
    """Any admin panel access (full or partial)."""
    @wraps(f)
    @require_auth
    def decorated(*args, **kwargs):
        if not user_has_admin_access(g.user):
            return jsonify({"error": "Admin access required."}), 403
        return f(*args, **kwargs)
    return decorated


def require_permission(permission: str):
    """Specific admin section permission."""
    def decorator(f):
        @wraps(f)
        @require_auth
        def decorated(*args, **kwargs):
            if not user_has_permission(g.user, permission):
                return jsonify({"error": "Admin access required."}), 403
            return f(*args, **kwargs)
        return decorated
    return decorator


@auth_bp.route("/send-email-otp", methods=["POST"])
def send_email_otp():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()

    if not _EMAIL_RE.match(email):
        return jsonify({"error": "Invalid email address."}), 400
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "An account with this email already exists."}), 409

    issue_error = _issue_email_otp(
        email,
        send_verification_otp,
        "Too many verification attempts. Try again later.",
    )
    if issue_error:
        return issue_error
    return jsonify({"message": "Verification code sent."})


@auth_bp.route("/verify-email-otp", methods=["POST"])
def verify_email_otp():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    otp = (data.get("otp") or "").strip()

    if not _EMAIL_RE.match(email):
        return jsonify({"error": "Invalid email address."}), 400
    if not otp or len(otp) != 6 or not otp.isdigit():
        return jsonify({"error": "Enter the 6-digit verification code."}), 400

    _, error = _consume_email_otp(email, otp)
    if error:
        return jsonify({"error": error}), 400

    return jsonify({
        "message": "Email verified.",
        "email_verification_token": _make_email_verification_token(email),
    })


@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    first_name = (data.get("first_name") or "").strip()
    last_name = (data.get("last_name") or "").strip()
    phone = (data.get("phone") or "").strip()
    verification_token = data.get("email_verification_token") or ""

    if not _EMAIL_RE.match(email):
        return jsonify({"error": "Invalid email address."}), 400
    if not _verify_email_token(verification_token, email):
        return jsonify({"error": "Please verify your email before creating an account."}), 400
    if not phone or not _PHONE_RE.match(phone):
        return jsonify({"error": "A valid phone number is required."}), 400
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters."}), 400
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "An account with this email already exists."}), 409

    user = User(
        email=email,
        first_name=first_name or None,
        last_name=last_name or None,
        phone=phone,
        email_verified=True,
    )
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


@auth_bp.route("/checkout/send-code", methods=["POST"])
def checkout_send_code():
    """Send OTP to email for checkout login or lightweight account creation."""
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()

    if not _EMAIL_RE.match(email):
        return jsonify({"error": "Enter a valid email address."}), 400

    issue_error = _issue_email_otp(
        email,
        send_login_otp,
        "Too many code requests. Try again later.",
    )
    if issue_error:
        return issue_error

    return jsonify({
        "message": "Verification code sent.",
        "masked_email": _mask_email(email),
    })


@auth_bp.route("/checkout/verify-code", methods=["POST"])
def checkout_verify_code():
    """Verify checkout OTP — log in existing user or create a lightweight shell account."""
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    otp = (data.get("otp") or "").strip()

    if not _EMAIL_RE.match(email):
        return jsonify({"error": "Enter a valid email address."}), 400
    if not otp or len(otp) != 6 or not otp.isdigit():
        return jsonify({"error": "Enter the 6-digit verification code."}), 400

    _, error = _consume_email_otp(email, otp)
    if error:
        return jsonify({"error": error}), 400

    user = User.query.filter_by(email=email, is_active=True).first()
    created = False
    if not user:
        user = User(email=email, email_verified=True)
        user.set_password(secrets.token_urlsafe(32))
        db.session.add(user)
        db.session.commit()
        created = True
    elif not user.email_verified:
        user.email_verified = True
        db.session.commit()

    last_address = _last_shipping_for_user(user.id)
    return jsonify({
        "token": _make_token(user),
        "user": user.to_dict(),
        "created": created,
        "last_address": last_address,
    })


@auth_bp.route("/checkout/send-login-code", methods=["POST"])
def checkout_send_login_code():
    data = request.get_json(silent=True) or {}
    phone = (data.get("phone") or "").strip()

    if not phone or not _PHONE_RE.match(phone):
        return jsonify({"error": "Enter a valid phone number."}), 400

    user = User.query.filter_by(phone=phone, is_active=True).first()
    if not user or not user.email:
        return jsonify({"error": "No account found for this mobile number. Continue as guest or sign up after checkout."}), 404

    issue_error = _issue_email_otp(
        user.email.lower(),
        send_login_otp,
        "Too many login code attempts. Try again later.",
    )
    if issue_error:
        return issue_error

    return jsonify({
        "message": "Login code sent.",
        "masked_email": _mask_email(user.email.lower()),
    })


@auth_bp.route("/checkout/verify-login-code", methods=["POST"])
def checkout_verify_login_code():
    data = request.get_json(silent=True) or {}
    phone = (data.get("phone") or "").strip()
    otp = (data.get("otp") or "").strip()

    if not phone or not _PHONE_RE.match(phone):
        return jsonify({"error": "Enter a valid phone number."}), 400
    if not otp or len(otp) != 6 or not otp.isdigit():
        return jsonify({"error": "Enter the 6-digit login code."}), 400

    user = User.query.filter_by(phone=phone, is_active=True).first()
    if not user or not user.email:
        return jsonify({"error": "No account found for this mobile number."}), 404

    _, error = _consume_email_otp(user.email.lower(), otp)
    if error:
        return jsonify({"error": error}), 400

    return jsonify({"token": _make_token(user), "user": user.to_dict()})


@auth_bp.route("/me", methods=["GET"])
@require_auth
def me():
    payload = g.user.to_dict()
    payload["last_address"] = _last_shipping_for_user(g.user.id)
    return jsonify(payload)


@auth_bp.route("/me", methods=["PATCH"])
@require_auth
def update_profile():
    data = request.get_json(silent=True) or {}
    if "first_name" in data:
        g.user.first_name = (data["first_name"] or "").strip() or None
    if "last_name" in data:
        g.user.last_name = (data["last_name"] or "").strip() or None
    if "phone" in data:
        phone = (data["phone"] or "").strip() or None
        if phone and not _PHONE_RE.match(phone):
            return jsonify({"error": "Invalid phone number."}), 400
        g.user.phone = phone
    if "password" in data and data["password"]:
        if len(data["password"]) < 8:
            return jsonify({"error": "Password must be at least 8 characters."}), 400
        g.user.set_password(data["password"])
    db.session.commit()
    return jsonify(g.user.to_dict())
