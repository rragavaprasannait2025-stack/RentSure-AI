"""Role-based authorization helpers backed by database User verification."""

from functools import wraps
from flask import g
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

from app.models import User, db
from app.utils.responses import error_response


def get_current_authenticated_user() -> User | None:
    """Resolve the active User record from the verified JWT identity."""
    raw_identity = get_jwt_identity()
    if raw_identity is None:
        return None
    try:
        user_id = int(raw_identity)
    except (TypeError, ValueError):
        return None

    user = db.session.get(User, user_id)
    if user is None or not user.is_active:
        return None
    return user


def try_get_optional_admin() -> User | None:
    """Return authenticated admin user if a valid admin JWT is present, else None."""
    try:
        verify_jwt_in_request(optional=True)
    except Exception:
        return None
    user = get_current_authenticated_user()
    if user and user.role == "admin":
        return user
    return None


def auth_required(fn):
    """Require a valid JWT belonging to an active user in the database."""

    @wraps(fn)
    def wrapper(*args, **kwargs):
        verify_jwt_in_request()
        user = get_current_authenticated_user()
        if user is None:
            return error_response(
                "Authenticated user account was not found or is inactive.", 401
            )
        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


def admin_required(fn):
    """Require a valid JWT belonging to an active administrator in the database.

    Never trusts client-supplied role headers or claims without DB verification.
    """

    @wraps(fn)
    def wrapper(*args, **kwargs):
        verify_jwt_in_request()
        user = get_current_authenticated_user()
        if user is None:
            return error_response(
                "Authenticated user account was not found or is inactive.", 401
            )
        if user.role != "admin":
            return error_response(
                "Administrator privileges are required for this operation.", 403
            )
        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper
