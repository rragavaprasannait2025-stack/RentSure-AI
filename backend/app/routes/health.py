"""System health and foundation metadata endpoints."""

from datetime import datetime, timezone
from flask import Blueprint, current_app
from sqlalchemy import inspect, text

from app.ai import get_ai_service_status
from app.models import db
from app.utils import error_response, success_response

health_bp = Blueprint("health", __name__)


@health_bp.get("/")
def api_index():
    """Return foundation API metadata and planned module status."""
    return success_response(
        data={
            "service": current_app.config.get("APP_NAME", "RentSure AI"),
            "version": current_app.config.get("API_VERSION", "0.1.0"),
            "phase": "Module 1 - Project Foundation and Architecture",
            "health_endpoint": "/api/health",
        },
        message="RentSure AI API foundation is running.",
    )


@health_bp.get("/health")
def health_check():
    """Verify API availability, live database connectivity, and AI config status."""
    db_status = "disconnected"
    db_dialect = None
    registered_tables: list[str] = []

    try:
        db.session.execute(text("SELECT 1"))
        engine = db.engine
        db_dialect = engine.dialect.name
        registered_tables = sorted(inspect(engine).get_table_names())
        db_status = "connected"
    except Exception as exc:  # pragma: no cover - defensive runtime check
        return error_response(
            message="Database connectivity check failed.",
            status_code=503,
            details={"database": "disconnected", "reason": str(exc)},
        )

    return success_response(
        data={
            "status": "healthy",
            "service": current_app.config.get("APP_NAME", "RentSure AI"),
            "version": current_app.config.get("API_VERSION", "0.1.0"),
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "database": {
                "status": db_status,
                "dialect": db_dialect,
                "tables_count": len(registered_tables),
                "tables": registered_tables,
            },
            "ai_service": get_ai_service_status(),
        },
        message="RentSure AI backend and database are healthy.",
    )
