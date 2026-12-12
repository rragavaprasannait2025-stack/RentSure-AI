"""Flask application factory for RentSure AI."""

from pathlib import Path
import os
from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from sqlalchemy import inspect, text

from app.config import get_config, validate_production_config
from app.models import RevokedToken, db
from app.routes import register_routes
from app.utils import register_error_handlers, register_jwt_error_handlers

jwt = JWTManager()


def _ensure_upload_directories(upload_root: str) -> None:
    """Create local upload directories for vehicles and inspections."""
    base = Path(upload_root)
    (base / "vehicles").mkdir(parents=True, exist_ok=True)
    (base / "inspections").mkdir(parents=True, exist_ok=True)


def _ensure_schema_compatibility() -> None:
    """Safely add Module 4 & 5 columns/indexes to existing SQLite databases without data loss."""
    inspector = inspect(db.engine)
    tables = set(inspector.get_table_names())

    if "payments" in tables:
        payment_cols = {col["name"] for col in inspector.get_columns("payments")}
        if "idempotency_key" not in payment_cols:
            db.session.execute(
                text("ALTER TABLE payments ADD COLUMN idempotency_key VARCHAR(64)")
            )
            db.session.execute(
                text(
                    "CREATE UNIQUE INDEX IF NOT EXISTS ix_payments_idempotency_key "
                    "ON payments (idempotency_key)"
                )
            )
            db.session.commit()

    if "inspections" in tables:
        insp_cols = {col["name"] for col in inspector.get_columns("inspections")}
        if "ai_metadata_json" not in insp_cols:
            db.session.execute(
                text("ALTER TABLE inspections ADD COLUMN ai_metadata_json JSON")
            )
        if "admin_notes" not in insp_cols:
            db.session.execute(
                text("ALTER TABLE inspections ADD COLUMN admin_notes TEXT")
            )
        db.session.execute(
            text(
                "CREATE UNIQUE INDEX IF NOT EXISTS uq_inspections_booking_stage "
                "ON inspections (booking_id, inspection_stage)"
            )
        )
        db.session.commit()


@jwt.token_in_blocklist_loader
def _is_token_revoked(_jwt_header, jwt_payload: dict) -> bool:
    """Check whether a JWT jti has been revoked via logout."""
    jti = jwt_payload.get("jti")
    if not jti:
        return True
    return (
        db.session.query(RevokedToken.id).filter(RevokedToken.jti == jti).first()
        is not None
    )


def create_app(config_name: str | None = None) -> Flask:
    """Create and configure the RentSure AI Flask application."""
    app = Flask(__name__)
    env_name = (config_name or os.getenv("FLASK_ENV") or "development").lower()
    config_cls = get_config(env_name)
    app.config.from_object(config_cls)

    if env_name == "production":
        validate_production_config(app.config)

    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": app.config["CORS_ORIGINS"],
                "methods": ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
                "allow_headers": ["Content-Type", "Authorization"],
            }
        },
        supports_credentials=True,
    )

    db.init_app(app)
    jwt.init_app(app)
    register_jwt_error_handlers(jwt)

    _ensure_upload_directories(app.config["UPLOAD_FOLDER"])
    register_routes(app)
    register_error_handlers(app)

    with app.app_context():
        db.create_all()
        _ensure_schema_compatibility()

    return app
