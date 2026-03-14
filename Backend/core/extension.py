"""Flask extensions - initialized here, bound to app in app factory."""
from pathlib import Path

from sqlalchemy import MetaData
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate

# All tables go in the scentora schema
metadata = MetaData(schema="scentora")
db = SQLAlchemy(metadata=metadata)
migrate = Migrate()

# Backend root - set directory when calling init_app
BACKEND_DIR = Path(__file__).resolve().parent.parent
