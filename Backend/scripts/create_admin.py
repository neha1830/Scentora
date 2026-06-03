"""Create or promote an admin user.

Usage:
    python scripts/create_admin.py --email admin@scentora.com --password SecurePass123
"""
import sys
import os
import argparse

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from dotenv import load_dotenv
load_dotenv()

from app import create_app
from core.extension import db
from app.models.user import User


def main():
    parser = argparse.ArgumentParser(description="Create or promote an admin user")
    parser.add_argument("--email", required=True, help="Admin email")
    parser.add_argument("--password", required=True, help="Admin password (min 8 chars)")
    args = parser.parse_args()

    app = create_app()
    with app.app_context():
        user = User.query.filter_by(email=args.email.lower()).first()
        if user:
            user.is_admin = True
            user.is_active = True
            if args.password:
                user.set_password(args.password)
            db.session.commit()
            print(f"✓ Promoted {user.email} to admin.")
        else:
            user = User(email=args.email.lower(), is_admin=True)
            user.set_password(args.password)
            db.session.add(user)
            db.session.commit()
            print(f"✓ Created admin user: {user.email}")


if __name__ == "__main__":
    main()
