#!/bin/bash
# Run this script to create/update all database tables.
# Applies all migrations. Add new migrations with: flask db migrate -m "your message"

cd "$(dirname "$0")"
source ../venv/bin/activate
export FLASK_APP=run:app

flask db upgrade
