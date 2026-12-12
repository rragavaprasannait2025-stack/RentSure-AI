"""Simulated payment workflow service with idempotency and ownership checks."""

from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import or_

from app.models import Booking, Payment, User, db
from app.services.booking_service import (
    find_overlapping_bookings,
    get_booking_for_user,
    serialize_booking,
)
from app.services.pricing_service import get_currency
from app.services.vehicle_service import ValidationError

ALLOWED_PAYMENT_METHODS = {"simulated_card", "simulated_wallet", "simulated_bank"}
ALLOWED_SIMULATED_OUTCOMES = {"success", "failed"}
FORBIDDEN_CARD_FIELDS = {"card_number", "cvv", "cvc", "expiry", "pin", "pan"}
DEMO_DISCLAIMER = "Demo Payment — No Real Money Charged"


def serialize_payment(
    payment: Payment, *, include_booking: bool = False, include_customer: bool = False
) -> dict:
    """Serialize a Payment record with simulated payment metadata."""
    data = {
        "id": payment.id,
        "booking_id": payment.booking_id,
        "user_id": payment.user_id,
        "amount": float(payment.amount),
        "currency": payment.currency,
        "payment_method": payment.payment_method,
        "transaction_reference": payment.transaction_reference,
        "idempotency_key": payment.idempotency_key,
        "status": payment.status,
        "is_simulated": payment.is_simulated,
        "disclaimer": DEMO_DISCLAIMER,
        "paid_at": payment.paid_at.isoformat() if payment.paid_at else None,
        "created_at": payment.created_at.isoformat() if payment.created_at else None,
    }
    if include_booking and payment.booking:
        data["booking_reference"] = payment.booking.booking_reference
        data["booking_status"] = payment.booking.status
        data["pickup_date"] = payment.booking.pickup_date.isoformat()
        data["return_date"] = payment.booking.return_date.isoformat()
    if include_customer and payment.user:
        data["customer"] = {
            "id": payment.user.id,
            "full_name": payment.user.full_name,
            "email": payment.user.email,
        }
    return data


def simulate_payment(user: User, payload: dict) -> tuple[dict, int]:
    """Process a simulated payment for a customer-owned booking in one transaction."""
    if not isinstance(payload, dict):
        raise ValidationError("Request body must be a JSON object.")

    # Never accept or store real payment credentials
    provided_keys = {str(k).lower() for k in payload.keys()}
    if provided_keys & FORBIDDEN_CARD_FIELDS:
        raise ValidationError(
            "Simulated payments do not accept or store real card numbers, CVV, expiry, or PINs.",
            status_code=400,
        )

    try:
        booking_id = int(payload.get("booking_id"))
    except (TypeError, ValueError):
        raise ValidationError(
            "A valid booking_id is required.", {"booking_id": "Invalid booking_id"}
        )

    outcome = (payload.get("outcome") or "success").strip().lower()
    if outcome not in ALLOWED_SIMULATED_OUTCOMES:
        raise ValidationError(
            "outcome must be 'success' or 'failed'.", {"outcome": "Invalid outcome"}
        )

    payment_method = (payload.get("payment_method") or "simulated_card").strip().lower()
    if payment_method not in ALLOWED_PAYMENT_METHODS:
        raise ValidationError(
            f"payment_method must be one of: {', '.join(sorted(ALLOWED_PAYMENT_METHODS))}."
        )

    raw_idem = payload.get("idempotency_key")
    idempotency_key = (
        raw_idem.strip()[:64] if isinstance(raw_idem, str) and raw_idem.strip() else None
    )

    booking = get_booking_for_user(booking_id, user)

    # Idempotent replay check
    if idempotency_key:
        existing_payment = Payment.query.filter_by(
            idempotency_key=idempotency_key
        ).first()
        if existing_payment is not None:
            if existing_payment.booking_id != booking.id:
                raise ValidationError(
                    "Idempotency key has already been used for another booking.",
                    status_code=409,
                )
            return {
                "payment": serialize_payment(existing_payment, include_booking=True),
                "booking": serialize_booking(booking),
                "idempotent_replay": True,
                "disclaimer": DEMO_DISCLAIMER,
            }, 200

    # Prevent duplicate charges or paying cancelled/completed bookings
    if booking.status in {"confirmed", "active", "completed"}:
        raise ValidationError(
            "This booking has already been paid and confirmed.",
            status_code=409,
        )
    if booking.status == "cancelled":
        raise ValidationError(
            "Cancelled bookings cannot be paid.",
            status_code=409,
        )

    if outcome == "success":
        if booking.vehicle and booking.vehicle.status in {"maintenance", "retired"}:
            raise ValidationError(
                f"Vehicle is currently '{booking.vehicle.status}' and cannot be confirmed.",
                status_code=409,
            )
        overlaps = find_overlapping_bookings(
            booking.vehicle_id,
            booking.pickup_date,
            booking.return_date,
            statuses=("confirmed", "active"),
            exclude_booking_id=booking.id,
        )
        if overlaps:
            raise ValidationError(
                "Vehicle dates are no longer available because another reservation was confirmed.",
                status_code=409,
            )

    tx_ref = f"SIM-TX-{datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')}-{uuid4().hex[:6].upper()}"
    is_success = outcome == "success"

    payment = Payment(
        booking_id=booking.id,
        user_id=booking.user_id,
        amount=booking.total_amount,
        currency=get_currency(),
        payment_method=payment_method,
        transaction_reference=tx_ref,
        idempotency_key=idempotency_key,
        status="completed" if is_success else "failed",
        is_simulated=True,
        paid_at=datetime.now(timezone.utc) if is_success else None,
    )
    booking.status = "confirmed" if is_success else "payment_failed"

    db.session.add(payment)
    db.session.commit()

    return {
        "payment": serialize_payment(payment, include_booking=True),
        "booking": serialize_booking(booking),
        "idempotent_replay": False,
        "disclaimer": DEMO_DISCLAIMER,
    }, 201


def get_payment_for_user(payment_id: int, user: User) -> Payment:
    """Return a single payment enforcing ownership unless requester is admin."""
    payment = db.session.get(Payment, payment_id)
    if payment is None:
        raise ValidationError("Payment record not found.", status_code=404)
    if user.role != "admin" and payment.user_id != user.id:
        raise ValidationError(
            "You do not have permission to access this payment record.",
            status_code=403,
        )
    return payment


def get_booking_payments_for_user(booking_id: int, user: User) -> list[Payment]:
    """Return all payment attempts for a booking owned by user (or admin)."""
    booking = get_booking_for_user(booking_id, user)
    return (
        Payment.query.filter_by(booking_id=booking.id)
        .order_by(Payment.created_at.desc(), Payment.id.desc())
        .all()
    )


def list_all_payments(args: dict) -> dict:
    """Admin paginated list of all simulated payment records."""
    query = (
        Payment.query.join(Booking, Payment.booking_id == Booking.id)
        .join(User, Payment.user_id == User.id)
    )

    status_filter = (args.get("status") or "").strip().lower()
    if status_filter and status_filter != "all":
        query = query.filter(Payment.status == status_filter)

    search = (args.get("search") or "").strip()
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            or_(
                Payment.transaction_reference.ilike(pattern),
                Booking.booking_reference.ilike(pattern),
                User.full_name.ilike(pattern),
                User.email.ilike(pattern),
            )
        )

    query = query.order_by(Payment.created_at.desc(), Payment.id.desc())

    try:
        page = max(1, int(args.get("page", 1)))
        per_page = min(50, max(1, int(args.get("per_page", 20))))
    except (TypeError, ValueError):
        raise ValidationError("Invalid pagination parameters.")

    total_items = query.count()
    total_pages = max(1, (total_items + per_page - 1) // per_page)
    items = query.offset((page - 1) * per_page).limit(per_page).all()

    return {
        "items": [
            serialize_payment(p, include_booking=True, include_customer=True)
            for p in items
        ],
        "pagination": {
            "page": page,
            "per_page": per_page,
            "total_items": total_items,
            "total_pages": total_pages,
            "has_next": page < total_pages,
            "has_prev": page > 1,
        },
    }
