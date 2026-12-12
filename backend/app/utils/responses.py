"""Shared API response helpers and Flask error handlers."""

from flask import Flask, jsonify


def success_response(data: dict | list | None = None, message: str = "OK", status_code: int = 200):
    """Build a consistent JSON success response."""
    payload = {
        "success": True,
        "message": message,
        "data": data if data is not None else {},
    }
    return jsonify(payload), status_code


def error_response(message: str, status_code: int = 400, details: dict | None = None):
    """Build a consistent JSON error response."""
    payload = {
        "success": False,
        "error": {
            "message": message,
            "code": status_code,
        },
    }
    if details:
        payload["error"]["details"] = details
    return jsonify(payload), status_code


def register_error_handlers(app: Flask) -> None:
    """Register standard JSON error handlers on the Flask app."""

    @app.errorhandler(400)
    def handle_bad_request(err):
        return error_response(getattr(err, "description", "Bad request"), 400)

    @app.errorhandler(404)
    def handle_not_found(_err):
        return error_response("Requested resource was not found.", 404)

    @app.errorhandler(405)
    def handle_method_not_allowed(_err):
        return error_response("HTTP method not allowed for this endpoint.", 405)

    @app.errorhandler(413)
    def handle_payload_too_large(_err):
        return error_response(
            "Uploaded file exceeds the maximum allowed request size.", 413
        )

    @app.errorhandler(500)
    def handle_internal_error(_err):
        return error_response("An unexpected internal server error occurred.", 500)


def register_jwt_error_handlers(jwt) -> None:
    """Ensure JWT authentication errors use the standard JSON error envelope."""

    @jwt.unauthorized_loader
    def handle_missing_token(reason: str):
        return error_response(f"Authentication required: {reason}", 401)

    @jwt.invalid_token_loader
    def handle_invalid_token(reason: str):
        return error_response(f"Invalid authentication token: {reason}", 401)

    @jwt.expired_token_loader
    def handle_expired_token(_jwt_header, _jwt_payload):
        return error_response("Authentication token has expired.", 401)

    @jwt.revoked_token_loader
    def handle_revoked_token(_jwt_header, _jwt_payload):
        return error_response(
            "Authentication token has been revoked. Please sign in again.", 401
        )
