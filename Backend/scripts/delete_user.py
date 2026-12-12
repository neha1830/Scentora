"""Delete a user by email (prod/local via DATABASE_URL).

Usage:
    python scripts/delete_user.py --email old@example.com
"""
import argparse
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from dotenv import load_dotenv

load_dotenv()

from app import create_app
from app.models.order import Order
from app.models.user import User
from core.extension import db


def main():
    parser = argparse.ArgumentParser(description="Delete a user by email")
    parser.add_argument("--email", required=True, help="Email to delete")
    args = parser.parse_args()

    email = args.email.strip().lower()

    app = create_app()
    with app.app_context():
        user = User.query.filter_by(email=email).first()
        if not user:
            print(f"No user found with email: {email}")
            return

        Order.query.filter_by(user_id=user.id).update({Order.user_id: None})
        db.session.delete(user)
        db.session.commit()
        print(f"✓ Deleted user: {email}")


if __name__ == "__main__":
    main()
