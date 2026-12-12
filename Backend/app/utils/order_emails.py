"""Branded order notification emails."""

from __future__ import annotations

from flask import current_app

from app.models.order import Order
from app.utils.email_service import send_email

GOLD = "#b8860b"
DARK = "#1a1a1a"
MUTED = "#666666"


def _frontend_url(path: str = "") -> str:
    base = current_app.config.get("FRONTEND_URL", "https://balvarri.com").rstrip("/")
    return f"{base}{path}"


def _admin_email() -> str:
    return current_app.config.get("ADMIN_NOTIFY_EMAIL", "support@balvarri.com")


def _format_inr(amount) -> str:
    return f"₹{float(amount):,.0f}"


def _items_lines(order: Order) -> list[str]:
    lines = []
    for item in order.items:
        line = f"{item.product_name} × {item.quantity} — {_format_inr(item.product_price * item.quantity)}"
        lines.append(line)
    return lines


def _items_html(order: Order) -> str:
    rows = ""
    for item in order.items:
        rows += f"""
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #f0ebe3;color:{DARK};font-size:14px;">{item.product_name}</td>
          <td style="padding:12px 8px;border-bottom:1px solid #f0ebe3;color:{MUTED};font-size:14px;text-align:center;">{item.quantity}</td>
          <td style="padding:12px 0;border-bottom:1px solid #f0ebe3;color:{DARK};font-size:14px;text-align:right;">{_format_inr(item.product_price * item.quantity)}</td>
        </tr>"""
    return f"""
    <table width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;">
      <tr>
        <th style="text-align:left;color:{MUTED};font-size:11px;letter-spacing:0.1em;text-transform:uppercase;padding-bottom:8px;">Item</th>
        <th style="text-align:center;color:{MUTED};font-size:11px;letter-spacing:0.1em;text-transform:uppercase;padding-bottom:8px;">Qty</th>
        <th style="text-align:right;color:{MUTED};font-size:11px;letter-spacing:0.1em;text-transform:uppercase;padding-bottom:8px;">Amount</th>
      </tr>
      {rows}
      <tr>
        <td colspan="2" style="padding-top:16px;color:{MUTED};font-size:13px;font-weight:bold;">Total</td>
        <td style="padding-top:16px;color:{GOLD};font-size:18px;font-weight:bold;text-align:right;">{_format_inr(order.total_amount)}</td>
      </tr>
    </table>"""


def _customer_shell(headline: str, subhead: str, body_html: str, cta_label: str | None = None, cta_url: str | None = None) -> str:
    cta = ""
    if cta_label and cta_url:
        cta = f"""
        <p style="text-align:center;margin:28px 0;">
          <a href="{cta_url}" style="display:inline-block;background:linear-gradient(135deg,#c9a227,#b8860b);color:#fff;text-decoration:none;padding:14px 32px;font-size:13px;letter-spacing:0.15em;text-transform:uppercase;border-radius:2px;">{cta_label}</a>
        </p>"""
    return f"""
    <div style="background:#faf8f5;padding:32px 16px;font-family:Georgia,'Times New Roman',serif;">
      <div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e8dfd0;box-shadow:0 8px 32px rgba(0,0,0,0.06);">
        <div style="background:linear-gradient(135deg,#1a1a1a,#2d2418);padding:28px 32px;text-align:center;">
          <p style="margin:0;color:{GOLD};font-size:11px;letter-spacing:0.35em;text-transform:uppercase;">Balvarri</p>
          <p style="margin:8px 0 0;color:#f5f0e8;font-size:13px;letter-spacing:0.2em;text-transform:uppercase;opacity:0.7;">Luxury Fragrances</p>
        </div>
        <div style="padding:32px;">
          <h1 style="margin:0 0 8px;color:{DARK};font-size:26px;font-weight:normal;letter-spacing:0.04em;">{headline}</h1>
          <p style="margin:0 0 24px;color:{GOLD};font-size:14px;letter-spacing:0.08em;">{subhead}</p>
          {body_html}
          {cta}
          <p style="margin:32px 0 0;padding-top:20px;border-top:1px solid #f0ebe3;color:#999;font-size:12px;text-align:center;line-height:1.7;">
            Thank you for choosing Balvarri.<br>
            <a href="{_frontend_url()}" style="color:{GOLD};text-decoration:none;">balvarri.com</a>
          </p>
        </div>
      </div>
    </div>"""


def _admin_shell(title: str, body_html: str, cta_label: str, cta_url: str) -> str:
    return f"""
    <div style="font-family:Georgia,serif;max-width:600px;margin:0 auto;color:{DARK};">
      <p style="letter-spacing:0.2em;text-transform:uppercase;color:{GOLD};font-size:12px;">Balvarri Admin</p>
      <h2 style="font-weight:normal;letter-spacing:0.04em;">{title}</h2>
      {body_html}
      <p style="margin:28px 0;">
        <a href="{cta_url}" style="display:inline-block;background:{GOLD};color:#fff;text-decoration:none;padding:12px 24px;font-size:13px;letter-spacing:0.12em;text-transform:uppercase;">{cta_label}</a>
      </p>
    </div>"""


def _order_details_html(order: Order) -> str:
    addr = "<br>".join(
        p for p in [
            order.shipping_address,
            ", ".join(x for x in [order.shipping_city, order.shipping_state, order.shipping_pincode] if x),
        ] if p
    )
    return f"""
    <p style="color:{MUTED};line-height:1.7;margin:0 0 16px;">
      <strong style="color:{DARK};">Order #{order.id}</strong><br>
      Customer: {order.shipping_name or '—'}<br>
      Phone: {order.shipping_phone or '—'}<br>
      Email: {order.customer_email or '—'}<br>
      Status: <strong>{order.status.title()}</strong><br>
      {addr}
    </p>
    {_items_html(order)}"""


def send_admin_new_order(order: Order) -> None:
    admin_url = _frontend_url("/admin/orders")
    subject = f"🛍 New order #{order.id} — {_format_inr(order.total_amount)}"
    text = (
        f"New order #{order.id}\n"
        f"Customer: {order.shipping_name}\n"
        f"Total: {_format_inr(order.total_amount)}\n"
        + "\n".join(_items_lines(order))
        + f"\n\nManage: {admin_url}"
    )
    html = _admin_shell(
        f"New order #{order.id}",
        _order_details_html(order),
        "View in Admin",
        admin_url,
    )
    send_email(_admin_email(), subject, html, text)


def send_admin_stale_order_reminder(order: Order, day: int) -> None:
    admin_url = _frontend_url("/admin/orders")
    status_label = order.status.title()
    subject = f"⏰ Reminder {day}/3 — Order #{order.id} stuck in {status_label}"
    text = (
        f"Order #{order.id} has been in \"{status_label}\" for over 5 days without moving to the next status.\n"
        f"Reminder {day} of 3.\n"
        f"Please update the order status in admin.\n\n"
        f"Manage: {admin_url}"
    )
    html = _admin_shell(
        f"Order #{order.id} hasn't moved from {status_label}",
        f"""
        <p style="color:{MUTED};line-height:1.7;">
          This order has stayed in <strong>{status_label}</strong> for more than 5 days
          without progressing to the next stage. This is reminder <strong>{day} of 3</strong>.
        </p>
        {_order_details_html(order)}
        """,
        "Update Order Status",
        admin_url,
    )
    send_email(_admin_email(), subject, html, text)


def send_customer_order_placed(order: Order) -> None:
    if not order.customer_email:
        return
    name = (order.shipping_name or "there").split()[0]
    subject = "✨ Your Balvarri order is in — the ritual begins"
    body = f"""
    <p style="color:{MUTED};line-height:1.8;font-size:15px;">
      Dear {name},<br><br>
      We've received your order and it's already being cherished by our team.
      Your chosen fragrance{'' if len(order.items) == 1 else 's'} will be prepared with the care every Balvarri scent deserves.
    </p>
    {_items_html(order)}
    <p style="color:{MUTED};line-height:1.8;font-size:14px;">
      <strong>What's next?</strong> We'll confirm your order shortly and keep you updated at every step until it arrives at your door.
    </p>"""
    html = _customer_shell(
        "Order placed successfully",
        f"Order #{order.id} · {_format_inr(order.total_amount)}",
        body,
        "Explore Balvarri",
        _frontend_url("/shop"),
    )
    text = f"Hi {name}, your Balvarri order #{order.id} is confirmed. Total: {_format_inr(order.total_amount)}"
    send_email(order.customer_email, subject, html, text, include_signature=False, from_name="Balvarri")


def send_customer_order_confirmed(order: Order) -> None:
    if not order.customer_email:
        return
    name = (order.shipping_name or "there").split()[0]
    subject = "🌟 Confirmed — we're preparing your fragrance for dispatch"
    body = f"""
    <p style="color:{MUTED};line-height:1.8;font-size:15px;">
      Dear {name},<br><br>
      Wonderful news — your order is <strong>confirmed</strong> and our team is now preparing your fragrance for dispatch.
      Each bottle is handled with precision, because luxury is in the details.
    </p>
    {_items_html(order)}
    <p style="color:{MUTED};line-height:1.8;font-size:14px;">
      We'll notify you the moment your parcel leaves our studio.
    </p>"""
    html = _customer_shell(
        "Preparing for dispatch",
        f"Order #{order.id}",
        body,
    )
    text = f"Hi {name}, your Balvarri order #{order.id} is confirmed and being prepared for dispatch."
    send_email(order.customer_email, subject, html, text, include_signature=False, from_name="Balvarri")


def send_customer_order_shipped(order: Order) -> None:
    if not order.customer_email:
        return
    name = (order.shipping_name or "there").split()[0]
    subject = "📦 On its way — your Balvarri fragrance is shipping"
    body = f"""
    <p style="color:{MUTED};line-height:1.8;font-size:15px;">
      Dear {name},<br><br>
      The wait is almost over — your order has <strong>shipped</strong> and is making its way to you.
      Get ready to unwrap something extraordinary.
    </p>
    {_items_html(order)}
    <p style="color:{MUTED};line-height:1.8;font-size:14px;">
      Your signature scent is en route. We hope it becomes part of your daily ritual.
    </p>"""
    html = _customer_shell(
        "Your order has shipped",
        f"Order #{order.id}",
        body,
    )
    text = f"Hi {name}, your Balvarri order #{order.id} has shipped!"
    send_email(order.customer_email, subject, html, text, include_signature=False, from_name="Balvarri")


def send_customer_order_delivered(order: Order) -> None:
    if not order.customer_email:
        return
    name = (order.shipping_name or "there").split()[0]
    subject = "🎁 Delivered — welcome to the world of Balvarri"
    body = f"""
    <p style="color:{MUTED};line-height:1.8;font-size:15px;">
      Dear {name},<br><br>
      Your order has been <strong>delivered</strong>. We hope the first spritz takes your breath away.
      You've just joined a community that believes fragrance is an art form.
    </p>
    {_items_html(order)}
    <p style="color:{MUTED};line-height:1.8;font-size:14px;">
      We'd love to see you again — discover more scents crafted for moments that matter.
    </p>"""
    html = _customer_shell(
        "Delivered with love",
        f"Order #{order.id}",
        body,
        "Shop Again",
        _frontend_url("/shop"),
    )
    text = f"Hi {name}, your Balvarri order #{order.id} has been delivered. Enjoy!"
    send_email(order.customer_email, subject, html, text, include_signature=False, from_name="Balvarri")
