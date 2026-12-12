"""Simulated payment endpoints (Hackathon Demo — No Real Money Charged)."""

from flask import Blueprint, g, request

from app.services.payment_service import (
    get_booking_payments_for_user,
    get_payment_for_user,
    list_all_payments,
    serialize_payment,
    simulate_payment,
)
from app.services.vehicle_service import ValidationError
from app.utils import error_response, success_response
from app.utils.auth import admin_required, auth_required

payments_bp = Blueprint("payments", __name__)


@payments_bp.post("/payments/simulate")
@auth_required
def post_simulate_payment():
    """Process a simulated payment for an authenticated customer's booking."""
    payload = request.get_json(silent=True)
    try:
        result, status_code = simulate_payment(g.current_user, payload)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    msg = (
        "Existing simulated payment returned (idempotent replay)."
        if result.get("idempotent_replay")
        else (
            "Simulated payment completed and booking confirmed."
            if result["payment"]["status"] == "completed"
            else "Simulated payment failed as requested."
        )
    )
    return success_response(data=result, message=msg, status_code=status_code)


@payments_bp.get("/payments/admin/all")
@admin_required
def admin_list_payments():
    """List all simulated payment records (Administrator only)."""
    try:
        result = list_all_payments(request.args)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data=result, message="All payment records retrieved successfully."
    )


@payments_bp.get("/payments/booking/<int:booking_id>")
@auth_required
def get_payments_for_booking(booking_id: int):
    """List simulated payment attempts for a booking owned by the requester (or admin)."""
    try:
        payments = get_booking_payments_for_user(booking_id, g.current_user)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data={"items": [serialize_payment(p, include_booking=True) for p in payments]},
        message="Booking payments retrieved successfully.",
    )


@payments_bp.get("/payments/<int:payment_id>")
@auth_required
def get_payment_detail(payment_id: int):
    """Retrieve a single payment record enforcing ownership (or admin)."""
    try:
        payment = get_payment_for_user(payment_id, g.current_user)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data={"payment": serialize_payment(payment, include_booking=True)},
        message="Payment retrieved successfully.",
    )
