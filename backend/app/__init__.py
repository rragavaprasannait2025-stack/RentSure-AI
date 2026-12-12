"""Flask application factory for RentSure AI."""

from pathlib import Path
from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager

from app.config import get_config
from app.models import db
from app.routes import register_routes
from app.utils import register_error_handlers

jwt = JWTManager()


def _ensure_upload_directories(upload_root: str) -> None:
    """Create local upload directories for vehicles and inspections."""
    base = Path(upload_root)
    (base / "vehicles").mkdir(parents=True, exist_ok=True)
    (base / "inspections").mkdir(parents=True, exist_ok=True)


def create_app(config_name: str | None = None) -> Flask:
    """Create and configure the RentSure AI Flask application."""
    app = Flask(__name__)
    config_cls = get_config(config_name)
    app.config.from_object(config_cls)

    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=True,
    )

    db.init_app(app)
    jwt.init_app(app)

    _ensure_upload_directories(app.config["UPLOAD_FOLDER"])
    register_routes(app)
    register_error_handlers(app)

    with app.app_context():
        db.create_all()

    return app
