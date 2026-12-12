"""Send daily admin reminders for stale orders (run via cron at 8:00 AM IST).

Crontab (UTC server, IST = UTC+5:30):
    30 2 * * * cd /opt/bzora && ./venv/bin/python scripts/send_order_reminders.py >> /var/log/bzora-reminders.log 2>&1
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from dotenv import load_dotenv

load_dotenv()

from app import create_app
from app.services.order_notifications import send_stale_order_reminders


def main():
    app = create_app()
    with app.app_context():
        count = send_stale_order_reminders()
        print(f"Sent {count} stale order reminder(s).")


if __name__ == "__main__":
    main()
