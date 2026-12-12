"""Blueprint registration for RentSure AI API."""

from flask import Flask

from app.routes.health import health_bp


def register_routes(app: Flask) -> None:
    """Attach all API blueprints under the /api prefix."""
    app.register_blueprint(health_bp, url_prefix="/api")
