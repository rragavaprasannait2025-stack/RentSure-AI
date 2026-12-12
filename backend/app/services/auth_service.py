"""Authentication, password hashing, profile, and token revocation services."""

from datetime import datetime, timezone
import re
from flask_jwt_extended import (
    create_access_token,
    create_refresh_token,
    decode_token,
)
from sqlalchemy import func
from werkzeug.security import check_password_hash, generate_password_hash

from app.models import RevokedToken, User, db
from app.services.vehicle_service import ValidationError

EMAIL_REGEX = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def serialize_user(user: User) -> dict:
    """Serialize safe user fields without exposing password hashes."""
    return {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "phone": user.phone,
        "role": user.role,
        "is_active": user.is_active,
        "created_at": user.created_at.isoformat() if user.created_at else None,
        "updated_at": user.updated_at.isoformat() if user.updated_at else None,
    }


def _validate_email(raw_email: str | None) -> str:
    email = raw_email.strip().lower() if isinstance(raw_email, str) else ""
    if not email or len(email) > 255 or not EMAIL_REGEX.match(email):
        raise ValidationError(
            "Please provide a valid email address.", {"email": "Invalid email format"}
        )
    return email


def _validate_password_strength(password: str | None, field: str = "password") -> str:
    if not isinstance(password, str) or len(password) < 8:
        raise ValidationError(
            f"{field} must be at least 8 characters long.",
            {field: "Minimum 8 characters required"},
        )
    if len(password) > 128:
        raise ValidationError(
            f"{field} must be at most 128 characters.",
            {field: "Password too long"},
        )
    has_letter = any(ch.isalpha() for ch in password)
    has_digit = any(ch.isdigit() for ch in password)
    if not (has_letter and has_digit):
        raise ValidationError(
            f"{field} must include at least one letter and one number.",
            {field: "Must contain at least one letter and one digit"},
        )
    return password


def _validate_full_name(raw_name: str | None) -> str:
    name = raw_name.strip() if isinstance(raw_name, str) else ""
    if len(name) < 2 or len(name) > 120:
        raise ValidationError(
            "Full name must be between 2 and 120 characters.",
            {"full_name": "Invalid length"},
        )
    return name


def _validate_phone(raw_phone: str | None) -> str | None:
    if raw_phone is None:
        return None
    phone = raw_phone.strip() if isinstance(raw_phone, str) else ""
    if not phone:
        return None
    if len(phone) > 32:
        raise ValidationError(
            "Phone number must be at most 32 characters.",
            {"phone": "Too long"},
        )
    return phone


def issue_token_pair(user: User) -> dict[str, str]:
    """Generate JWT access and refresh tokens for an active user."""
    identity = str(user.id)
    return {
        "access_token": create_access_token(identity=identity),
        "refresh_token": create_refresh_token(identity=identity),
    }


def register_customer(payload: dict) -> tuple[User, dict[str, str]]:
    """Register a new customer account (public admin registration is never allowed)."""
    if not isinstance(payload, dict):
        raise ValidationError("Request body must be a JSON object.")

    full_name = _validate_full_name(payload.get("full_name"))
    email = _validate_email(payload.get("email"))
    phone = _validate_phone(payload.get("phone"))
    password = _validate_password_strength(payload.get("password"), "password")

    existing = User.query.filter(func.lower(User.email) == email).first()
    if existing is not None:
        raise ValidationError(
            "An account with this email address already exists.",
            {"email": "Email already registered"},
            status_code=409,
        )

    user = User(
        full_name=full_name,
        email=email,
        phone=phone,
        password_hash=generate_password_hash(password, method="scrypt"),
        role="customer",
        is_active=True,
    )
    db.session.add(user)
    db.session.commit()
    tokens = issue_token_pair(user)
    return user, tokens


def authenticate_user(payload: dict) -> tuple[User, dict[str, str]]:
    """Verify email/password credentials and return active user + JWT pair."""
    if not isinstance(payload, dict):
        raise ValidationError("Request body must be a JSON object.")

    email = _validate_email(payload.get("email"))
    password = payload.get("password")
    if not isinstance(password, str) or not password:
        raise ValidationError(
            "Password is required.", {"password": "Password is required"}
        )

    user = User.query.filter(func.lower(User.email) == email).first()
    if user is None or not check_password_hash(user.password_hash, password):
        raise ValidationError("Invalid email or password.", status_code=401)
    if not user.is_active:
        raise ValidationError("This account is inactive.", status_code=403)

    tokens = issue_token_pair(user)
    return user, tokens


def revoke_jwt_payload(jwt_payload: dict, user_id: int | None = None) -> None:
    """Persist a JWT jti in revoked_tokens if not already present."""
    jti = jwt_payload.get("jti")
    if not jti:
        return
    if RevokedToken.query.filter_by(jti=jti).first() is not None:
        return

    exp_ts = jwt_payload.get("exp")
    expires_at = (
        datetime.fromtimestamp(exp_ts, tz=timezone.utc) if exp_ts else None
    )
    record = RevokedToken(
        jti=jti,
        token_type=jwt_payload.get("type", "access"),
        user_id=user_id,
        expires_at=expires_at,
    )
    db.session.add(record)


def revoke_optional_refresh_token(raw_refresh_token: str | None, user_id: int) -> None:
    """Best-effort revocation of an optional refresh token supplied during logout."""
    if not isinstance(raw_refresh_token, str) or not raw_refresh_token.strip():
        return
    try:
        decoded = decode_token(raw_refresh_token.strip())
    except Exception:
        return
    sub = decoded.get("sub")
    if str(sub) == str(user_id):
        revoke_jwt_payload(decoded, user_id=user_id)


def update_user_profile(user: User, payload: dict) -> User:
    """Update allowed profile fields (full_name, phone) for authenticated user."""
    if not isinstance(payload, dict):
        raise ValidationError("Request body must be a JSON object.")

    if "full_name" in payload:
        user.full_name = _validate_full_name(payload.get("full_name"))
    if "phone" in payload:
        user.phone = _validate_phone(payload.get("phone"))

    db.session.commit()
    return user


def change_user_password(user: User, payload: dict) -> None:
    """Verify current password and update to a new scrypt-hashed password."""
    if not isinstance(payload, dict):
        raise ValidationError("Request body must be a JSON object.")

    current_password = payload.get("current_password")
    new_password = payload.get("new_password")
    if not isinstance(current_password, str) or not current_password:
        raise ValidationError(
            "Current password is required.",
            {"current_password": "Current password is required"},
        )
    if not check_password_hash(user.password_hash, current_password):
        raise ValidationError(
            "Current password is incorrect.",
            {"current_password": "Incorrect password"},
            status_code=400,
        )

    _validate_password_strength(new_password, "new_password")
    if current_password == new_password:
        raise ValidationError(
            "New password must differ from the current password.",
            {"new_password": "Must be different from current password"},
        )

    user.password_hash = generate_password_hash(new_password, method="scrypt")
    db.session.commit()
