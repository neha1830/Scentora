#!/usr/bin/env python3
"""
Run this script to create/update all database tables.
Applies all migrations - run `flask db upgrade` to set up the database.
Usage:
    python setup_database.py
    # or: flask db upgrade  (with venv activated and FLASK_APP=run:app)
"""
import subprocess
import sys
from pathlib import Path

# Backend directory (where this script lives)
BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent
VENV_PYTHON = PROJECT_ROOT / "venv" / "bin" / "python"


def main():
    python = str(VENV_PYTHON) if VENV_PYTHON.exists() else sys.executable
    env = {"FLASK_APP": "run:app", **__import__("os").environ}
    result = subprocess.run(
        [python, "-m", "flask", "db", "upgrade"],
        cwd=str(BACKEND_DIR),
        env=env,
    )
    sys.exit(result.returncode)


if __name__ == "__main__":
    main()
