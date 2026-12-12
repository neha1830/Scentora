"""Fire-and-forget order email notifications."""

import datetime
import logging

from sqlalchemy.orm import joinedload

from app.models.order import Order
from app.utils import order_emails
from app.utils.async_tasks import run_in_background

logger = logging.getLogger(__name__)

STALE_STATUS_DAYS = 5
MAX_ADMIN_REMINDERS = 3

_CUSTOMER_STATUS_EMAILS = {
    "confirmed": order_emails.send_customer_order_confirmed,
    "shipped": order_emails.send_customer_order_shipped,
    "delivered": order_emails.send_customer_order_delivered,
}


def _load_order(order_id: int) -> Order | None:
    from core.extension import db

    return (
        db.session.query(Order)
        .options(joinedload(Order.items))
        .filter_by(id=order_id)
        .first()
    )


def _safe_send(label: str, fn, *args) -> None:
    try:
        fn(*args)
    except Exception:
        logger.exception("Failed to send %s email", label)


def notify_order_placed(order_id: int) -> None:
    def _work() -> None:
        order = _load_order(order_id)
        if not order:
            logger.warning("Order %s not found for placement emails", order_id)
            return
        _safe_send("admin new order", order_emails.send_admin_new_order, order)
        _safe_send("customer order placed", order_emails.send_customer_order_placed, order)

    run_in_background(_work)


def notify_order_status_changed(order_id: int, old_status: str, new_status: str) -> None:
    if old_status == new_status:
        return
    sender = _CUSTOMER_STATUS_EMAILS.get(new_status)
    if not sender:
        return

    def _work() -> None:
        order = _load_order(order_id)
        if not order:
            logger.warning("Order %s not found for status email", order_id)
            return
        _safe_send(f"customer order {new_status}", sender, order)

    run_in_background(_work)


def send_stale_order_reminders() -> int:
    """Remind admin when an order has stayed in the same status for 5+ days."""
    from core.extension import db

    now = datetime.datetime.now(datetime.timezone.utc)
    cutoff = now - datetime.timedelta(days=STALE_STATUS_DAYS)
    today = now.date()

    orders = (
        Order.query
        .filter(Order.status.notin_(["delivered", "cancelled"]))
        .filter(Order.status_changed_at.isnot(None))
        .filter(Order.status_changed_at <= cutoff)
        .filter(Order.admin_reminder_count < MAX_ADMIN_REMINDERS)
        .all()
    )

    sent = 0
    for order in orders:
        last = order.last_admin_reminder_at
        if last is not None:
            last_date = last.date() if last.tzinfo else last.replace(tzinfo=datetime.timezone.utc).date()
            if last_date >= today:
                continue

        day = order.admin_reminder_count + 1
        try:
            order_emails.send_admin_stale_order_reminder(order, day)
            order.admin_reminder_count = day
            order.last_admin_reminder_at = now
            sent += 1
        except Exception:
            logger.exception("Failed stale order reminder for order %s", order.id)

    if sent:
        db.session.commit()
    return sent
