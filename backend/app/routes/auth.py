"""Authentication, profile, and JWT session endpoints."""

from flask import Blueprint, g, request
from flask_jwt_extended import create_access_token, get_jwt, jwt_required

from app.models import db
from app.services.auth_service import (
    authenticate_user,
    change_user_password,
    register_customer,
    revoke_jwt_payload,
    revoke_optional_refresh_token,
    serialize_user,
    update_user_profile,
)
from app.services.vehicle_service import ValidationError
from app.utils import error_response, success_response
from app.utils.auth import auth_required, get_current_authenticated_user

auth_bp = Blueprint("auth", __name__)


@auth_bp.post("/auth/register")
def register():
    """Register a new customer account and issue JWT tokens."""
    payload = request.get_json(silent=True)
    try:
        user, tokens = register_customer(payload)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data={
            "user": serialize_user(user),
            "access_token": tokens["access_token"],
            "refresh_token": tokens["refresh_token"],
        },
        message="Account registered successfully.",
        status_code=201,
    )


@auth_bp.post("/auth/login")
def login():
    """Authenticate an existing customer or administrator account."""
    payload = request.get_json(silent=True)
    try:
        user, tokens = authenticate_user(payload)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data={
            "user": serialize_user(user),
            "access_token": tokens["access_token"],
            "refresh_token": tokens["refresh_token"],
        },
        message="Signed in successfully.",
    )


@auth_bp.post("/auth/logout")
@auth_required
def logout():
    """Revoke the current access token (and optional refresh token) in the database."""
    jwt_payload = get_jwt()
    revoke_jwt_payload(jwt_payload, user_id=g.current_user.id)

    body = request.get_json(silent=True) or {}
    revoke_optional_refresh_token(body.get("refresh_token"), user_id=g.current_user.id)
    db.session.commit()

    return success_response(message="Signed out and token revoked successfully.")


@auth_bp.get("/auth/me")
@auth_required
def get_me():
    """Return the currently authenticated user's profile from the database."""
    return success_response(
        data={"user": serialize_user(g.current_user)},
        message="Authenticated user profile retrieved.",
    )


@auth_bp.post("/auth/refresh")
@jwt_required(refresh=True)
def refresh_access_token():
    """Issue a new access token from a valid, non-revoked refresh token."""
    user = get_current_authenticated_user()
    if user is None:
        return error_response(
            "Authenticated user account was not found or is inactive.", 401
        )
    new_access_token = create_access_token(identity=str(user.id))
    return success_response(
        data={
            "access_token": new_access_token,
            "user": serialize_user(user),
        },
        message="Access token refreshed successfully.",
    )


@auth_bp.patch("/auth/profile")
@auth_required
def patch_profile():
    """Update authenticated user's full_name and/or phone."""
    payload = request.get_json(silent=True)
    try:
        updated_user = update_user_profile(g.current_user, payload)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data={"user": serialize_user(updated_user)},
        message="Profile updated successfully.",
    )


@auth_bp.patch("/auth/change-password")
@auth_required
def patch_password():
    """Change authenticated user's password after verifying current password."""
    payload = request.get_json(silent=True)
    try:
        change_user_password(g.current_user, payload)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(message="Password updated successfully.")
