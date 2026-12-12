"""Blueprint registration for RentSure AI API."""

from flask import Flask

from app.routes.admin import admin_bp
from app.routes.assistant import assistant_bp
from app.routes.auth import auth_bp
from app.routes.bookings import bookings_bp
from app.routes.health import health_bp
from app.routes.inspections import inspections_bp
from app.routes.payments import payments_bp
from app.routes.vehicles import vehicles_bp


def register_routes(app: Flask) -> None:
    """Attach all API blueprints under the /api prefix."""
    app.register_blueprint(health_bp, url_prefix="/api")
    app.register_blueprint(auth_bp, url_prefix="/api")
    app.register_blueprint(vehicles_bp, url_prefix="/api")
    app.register_blueprint(bookings_bp, url_prefix="/api")
    app.register_blueprint(payments_bp, url_prefix="/api")
    app.register_blueprint(inspections_bp, url_prefix="/api")
    app.register_blueprint(assistant_bp, url_prefix="/api")
    app.register_blueprint(admin_bp, url_prefix="/api")
