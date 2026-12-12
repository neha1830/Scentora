"""Customer order placement and lookup."""

import datetime

from flask import Blueprint, jsonify, request, g

from core.extension import db
from app.models.order import Order, OrderItem
from app.models.user import User
from app.routes.auth_routes import require_auth
from app.services.order_notifications import notify_order_placed
from app.utils.async_tasks import run_in_background

order_bp = Blueprint("orders", __name__, url_prefix="/api/orders")


def _resolve_user_id_and_email(data: dict) -> tuple[int | None, str | None]:
    user_id = None
    customer_email = (data.get("customer_email") or "").strip().lower() or None

    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        try:
            import jwt
            from flask import current_app
            payload = jwt.decode(auth_header[7:], current_app.config["SECRET_KEY"], algorithms=["HS256"])
            user = User.query.get(int(payload.get("sub")))
            if user and user.is_active:
                user_id = user.id
                if not customer_email:
                    customer_email = user.email
        except Exception:
            pass

    return user_id, customer_email


@order_bp.route("", methods=["POST"])
def create_order():
    """Place a new order (guest or authenticated)."""
    data = request.get_json(silent=True) or {}

    items_data = data.get("items") or []
    if not items_data:
        return jsonify({"error": "Order must have at least one item."}), 400

    user_id, customer_email = _resolve_user_id_and_email(data)
    if not customer_email:
        return jsonify({"error": "Email is required to place an order."}), 400

    total = float(data.get("total_amount", 0))

    order = Order(
        user_id=user_id,
        customer_email=customer_email,
        total_amount=total,
        shipping_name=data.get("shipping_name"),
        shipping_phone=data.get("shipping_phone"),
        shipping_address=data.get("shipping_address"),
        shipping_city=data.get("shipping_city"),
        shipping_state=data.get("shipping_state"),
        shipping_pincode=data.get("shipping_pincode"),
        notes=data.get("notes"),
        status_changed_at=datetime.datetime.now(datetime.timezone.utc),
    )
    db.session.add(order)
    db.session.flush()

    for item in items_data:
        db.session.add(OrderItem(
            order_id=order.id,
            product_id=item.get("product_id"),
            product_name=item.get("product_name", ""),
            product_price=float(item.get("product_price", 0)),
            quantity=int(item.get("quantity", 1)),
        ))

    db.session.commit()

    order_id = order.id
    order_status = order.status
    run_in_background(notify_order_placed, order_id)

    return jsonify({"id": order_id, "status": order_status}), 201


@order_bp.route("/<int:order_id>", methods=["GET"])
@require_auth
def get_order(order_id: int):
    """Fetch order details - user can only see their own."""
    order = Order.query.get_or_404(order_id)
    if not g.user.is_admin and order.user_id != g.user.id:
        return jsonify({"error": "Access denied."}), 403

    return jsonify({
        "id": order.id,
        "status": order.status,
        "total_amount": float(order.total_amount),
        "shipping_name": order.shipping_name,
        "shipping_city": order.shipping_city,
        "shipping_state": order.shipping_state,
        "created_at": order.created_at.isoformat() if order.created_at else None,
        "items": [
            {
                "product_id": i.product_id,
                "product_name": i.product_name,
                "product_price": float(i.product_price),
                "quantity": i.quantity,
            }
            for i in order.items
        ],
    })
