"""Customer order placement and lookup."""

from flask import Blueprint, jsonify, request, g

from core.extension import db
from app.models.order import Order, OrderItem
from app.models.product import Product
from app.routes.auth_routes import require_auth

order_bp = Blueprint("orders", __name__, url_prefix="/api/orders")


@order_bp.route("", methods=["POST"])
def create_order():
    """Place a new order (guest or authenticated)."""
    data = request.get_json(silent=True) or {}

    items_data = data.get("items") or []
    if not items_data:
        return jsonify({"error": "Order must have at least one item."}), 400

    # Optional auth
    user_id = None
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        try:
            import jwt
            from flask import current_app
            from app.models.user import User
            payload = jwt.decode(auth_header[7:], current_app.config["SECRET_KEY"], algorithms=["HS256"])
            user = User.query.get(payload.get("sub"))
            if user and user.is_active:
                user_id = user.id
        except Exception:
            pass

    total = float(data.get("total_amount", 0))

    order = Order(
        user_id=user_id,
        total_amount=total,
        shipping_name=data.get("shipping_name"),
        shipping_phone=data.get("shipping_phone"),
        shipping_address=data.get("shipping_address"),
        shipping_city=data.get("shipping_city"),
        shipping_state=data.get("shipping_state"),
        shipping_pincode=data.get("shipping_pincode"),
        notes=data.get("notes"),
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
    return jsonify({"id": order.id, "status": order.status}), 201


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
