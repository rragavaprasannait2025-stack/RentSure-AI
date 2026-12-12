"""Vehicle booking, availability, and admin booking management endpoints."""

from flask import Blueprint, g, request

from app.services.booking_service import (
    admin_update_booking_status,
    cancel_booking,
    check_vehicle_availability,
    create_booking,
    get_booking_for_user,
    get_customer_bookings,
    list_all_bookings,
    serialize_booking,
)
from app.services.vehicle_service import ValidationError
from app.utils import error_response, success_response
from app.utils.auth import admin_required, auth_required

bookings_bp = Blueprint("bookings", __name__)


@bookings_bp.get("/bookings/availability")
def availability_check():
    """Check vehicle availability and return server-calculated pricing preview."""
    raw_vehicle_id = request.args.get("vehicle_id")
    try:
        vehicle_id = int(raw_vehicle_id)
    except (TypeError, ValueError):
        return error_response("A valid vehicle_id query parameter is required.", 400)

    try:
        result = check_vehicle_availability(
            vehicle_id,
            request.args.get("pickup_date"),
            request.args.get("return_date"),
        )
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data=result,
        message="Availability and pricing calculated.",
    )


@bookings_bp.post("/bookings")
@auth_required
def post_booking():
    """Create a pending_payment reservation using server-side pricing."""
    payload = request.get_json(silent=True)
    try:
        booking = create_booking(g.current_user, payload)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data={"booking": serialize_booking(booking)},
        message="Reservation created. Proceed to simulated payment to confirm.",
        status_code=201,
    )


@bookings_bp.get("/bookings")
@auth_required
def list_my_bookings():
    """List bookings owned by the currently authenticated user."""
    status_filter = request.args.get("status")
    try:
        bookings = get_customer_bookings(g.current_user, status_filter)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data={"items": [serialize_booking(b) for b in bookings]},
        message="Bookings retrieved successfully.",
    )


@bookings_bp.get("/bookings/admin/all")
@admin_required
def admin_list_bookings():
    """List all customer bookings with filters and pagination (Administrator only)."""
    try:
        result = list_all_bookings(request.args)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data=result,
        message="All bookings retrieved successfully.",
    )


@bookings_bp.patch("/bookings/admin/<int:booking_id>/status")
@admin_required
def admin_patch_booking_status(booking_id: int):
    """Transition booking status under strict state-machine validation (Admin only)."""
    payload = request.get_json(silent=True) or {}
    try:
        booking = admin_update_booking_status(booking_id, payload.get("status"))
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data={"booking": serialize_booking(booking, include_customer=True)},
        message=f"Booking status updated to '{booking.status}'.",
    )


@bookings_bp.get("/bookings/<int:booking_id>")
@auth_required
def get_booking_detail(booking_id: int):
    """Retrieve a single booking enforcing ownership unless requester is admin."""
    try:
        booking = get_booking_for_user(booking_id, g.current_user)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    include_customer = g.current_user.role == "admin"
    return success_response(
        data={"booking": serialize_booking(booking, include_customer=include_customer)},
        message="Booking details retrieved successfully.",
    )


@bookings_bp.patch("/bookings/<int:booking_id>/cancel")
@auth_required
def patch_cancel_booking(booking_id: int):
    """Cancel an eligible booking owned by the user (or by an admin)."""
    try:
        booking = cancel_booking(booking_id, g.current_user)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data={"booking": serialize_booking(booking)},
        message="Booking cancelled successfully.",
    )
