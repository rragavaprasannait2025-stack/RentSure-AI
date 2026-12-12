"""Vehicle availability, booking creation, cancellation, and admin lifecycle services."""

from datetime import date, datetime, timezone
from uuid import uuid4
from sqlalchemy import and_, or_, text

from app.models import Booking, Payment, User, Vehicle, db
from app.services.pricing_service import calculate_rental_pricing
from app.services.vehicle_service import ValidationError, serialize_vehicle

ALLOWED_BOOKING_STATUSES = {
    "pending_payment",
    "confirmed",
    "active",
    "completed",
    "cancelled",
    "payment_failed",
}

BLOCKING_BOOKING_STATUSES = ("pending_payment", "confirmed", "active")
CANCELLABLE_STATUSES = {"pending_payment", "payment_failed", "confirmed"}

ADMIN_STATUS_TRANSITIONS = {
    "pending_payment": {"confirmed", "cancelled", "payment_failed"},
    "payment_failed": {"pending_payment", "cancelled"},
    "confirmed": {"active", "cancelled"},
    "active": {"completed"},
    "completed": set(),
    "cancelled": set(),
}

MAX_RENTAL_DAYS = 90


def serialize_payment_summary(payment: Payment) -> dict:
    """Serialize simulated payment summary for booking responses."""
    return {
        "id": payment.id,
        "booking_id": payment.booking_id,
        "amount": float(payment.amount),
        "currency": payment.currency,
        "payment_method": payment.payment_method,
        "transaction_reference": payment.transaction_reference,
        "status": payment.status,
        "is_simulated": payment.is_simulated,
        "paid_at": payment.paid_at.isoformat() if payment.paid_at else None,
        "created_at": payment.created_at.isoformat() if payment.created_at else None,
    }


def serialize_booking(
    booking: Booking, *, include_customer: bool = False
) -> dict:
    """Serialize a Booking record with vehicle, pricing, and latest payment details."""
    ordered_payments = sorted(
        booking.payments,
        key=lambda p: (p.created_at or datetime.min.replace(tzinfo=timezone.utc), p.id),
        reverse=True,
    )
    latest_payment = (
        serialize_payment_summary(ordered_payments[0]) if ordered_payments else None
    )

    payload = {
        "id": booking.id,
        "booking_reference": booking.booking_reference,
        "user_id": booking.user_id,
        "vehicle_id": booking.vehicle_id,
        "pickup_date": booking.pickup_date.isoformat(),
        "return_date": booking.return_date.isoformat(),
        "pickup_location": booking.pickup_location,
        "return_location": booking.return_location,
        "daily_rate_snapshot": float(booking.daily_rate_snapshot),
        "total_days": booking.total_days,
        "subtotal": float(booking.subtotal),
        "taxes_and_fees": float(booking.taxes_and_fees),
        "total_amount": float(booking.total_amount),
        "status": booking.status,
        "notes": booking.notes,
        "can_cancel": booking.status in CANCELLABLE_STATUSES,
        "can_pay": booking.status in {"pending_payment", "payment_failed"},
        "created_at": booking.created_at.isoformat() if booking.created_at else None,
        "updated_at": booking.updated_at.isoformat() if booking.updated_at else None,
        "vehicle": serialize_vehicle(booking.vehicle) if booking.vehicle else None,
        "latest_payment": latest_payment,
        "payments": [serialize_payment_summary(p) for p in ordered_payments],
    }

    if include_customer and booking.user:
        payload["customer"] = {
            "id": booking.user.id,
            "full_name": booking.user.full_name,
            "email": booking.user.email,
            "phone": booking.user.phone,
        }

    return payload


def parse_booking_dates(raw_pickup: str | None, raw_return: str | None) -> tuple[date, date]:
    """Parse and validate ISO pickup and return dates."""
    if not raw_pickup or not raw_return:
        raise ValidationError(
            "Both pickup_date and return_date are required.",
            {"dates": "pickup_date and return_date are required"},
        )

    try:
        pickup = date.fromisoformat(str(raw_pickup).strip())
        ret = date.fromisoformat(str(raw_return).strip())
    except ValueError:
        raise ValidationError(
            "Dates must use ISO format YYYY-MM-DD.",
            {"dates": "Invalid YYYY-MM-DD date format"},
        )

    today = datetime.now(timezone.utc).date()
    if pickup < today:
        raise ValidationError(
            "Pickup date cannot be in the past.",
            {"pickup_date": "Cannot be earlier than today"},
        )

    if ret <= pickup:
        raise ValidationError(
            "Return date must be at least one day after pickup date.",
            {"return_date": "Must be later than pickup_date"},
        )

    duration = (ret - pickup).days
    if duration > MAX_RENTAL_DAYS:
        raise ValidationError(
            f"Rental duration cannot exceed {MAX_RENTAL_DAYS} days.",
            {"return_date": f"Maximum duration is {MAX_RENTAL_DAYS} days"},
        )

    return pickup, ret


def find_overlapping_bookings(
    vehicle_id: int,
    pickup: date,
    ret: date,
    *,
    statuses: tuple[str, ...] = BLOCKING_BOOKING_STATUSES,
    exclude_booking_id: int | None = None,
) -> list[Booking]:
    """Return any bookings on the same vehicle overlapping [pickup, ret)."""
    query = Booking.query.filter(
        Booking.vehicle_id == vehicle_id,
        Booking.status.in_(statuses),
        Booking.pickup_date < ret,
        Booking.return_date > pickup,
    )
    if exclude_booking_id is not None:
        query = query.filter(Booking.id != exclude_booking_id)
    return query.order_by(Booking.pickup_date.asc()).all()


def check_vehicle_availability(
    vehicle_id: int, raw_pickup: str | None, raw_return: str | None
) -> dict:
    """Validate dates, vehicle operational status, overlaps, and compute pricing."""
    vehicle = db.session.get(Vehicle, vehicle_id)
    if vehicle is None or vehicle.status == "retired":
        raise ValidationError("Vehicle not found.", status_code=404)

    pickup, ret = parse_booking_dates(raw_pickup, raw_return)
    total_days = (ret - pickup).days
    pricing = calculate_rental_pricing(vehicle.daily_rate, total_days)

    if vehicle.status in {"maintenance", "retired"}:
        return {
            "available": False,
            "reason": f"Vehicle is currently in '{vehicle.status}' status and cannot be booked.",
            "vehicle_status": vehicle.status,
            "pricing": pricing["breakdown"],
            "conflicting_ranges": [],
        }

    overlaps = find_overlapping_bookings(vehicle.id, pickup, ret)
    if overlaps:
        return {
            "available": False,
            "reason": "Vehicle already has a reservation overlapping the selected dates.",
            "vehicle_status": vehicle.status,
            "pricing": pricing["breakdown"],
            "conflicting_ranges": [
                {
                    "pickup_date": b.pickup_date.isoformat(),
                    "return_date": b.return_date.isoformat(),
                    "status": b.status,
                }
                for b in overlaps
            ],
        }

    return {
        "available": True,
        "reason": None,
        "vehicle_status": vehicle.status,
        "pricing": pricing["breakdown"],
        "conflicting_ranges": [],
    }


def _acquire_write_transaction_for_vehicle(vehicle_id: int) -> Vehicle | None:
    """Lock the vehicle row on PostgreSQL/MySQL or serialize writes on SQLite."""
    dialect = db.engine.dialect.name
    if dialect == "sqlite":
        db.session.commit()
        db.session.execute(text("BEGIN IMMEDIATE"))
        return db.session.get(Vehicle, vehicle_id)
    return (
        db.session.query(Vehicle)
        .filter(Vehicle.id == vehicle_id)
        .with_for_update()
        .first()
    )


def create_booking(customer: User, payload: dict) -> Booking:
    """Create a pending_payment reservation using server-calculated pricing."""
    customer_id = customer.id
    if customer.role != "customer":
        raise ValidationError(
            "Only customer accounts can place rental bookings.",
            status_code=403,
        )
    if not isinstance(payload, dict):
        raise ValidationError("Request body must be a JSON object.")

    try:
        vehicle_id = int(payload.get("vehicle_id"))
    except (TypeError, ValueError):
        raise ValidationError(
            "A valid vehicle_id is required.", {"vehicle_id": "Invalid vehicle_id"}
        )

    pickup, ret = parse_booking_dates(
        payload.get("pickup_date"), payload.get("return_date")
    )

    notes_raw = payload.get("notes")
    notes = notes_raw.strip()[:500] if isinstance(notes_raw, str) and notes_raw.strip() else None

    vehicle = _acquire_write_transaction_for_vehicle(vehicle_id)
    if vehicle is None or vehicle.status == "retired":
        db.session.rollback()
        raise ValidationError("Vehicle not found.", status_code=404)

    if vehicle.status in {"maintenance", "retired"}:
        db.session.rollback()
        raise ValidationError(
            f"Vehicle is currently '{vehicle.status}' and unavailable for booking.",
            status_code=409,
        )

    overlaps = find_overlapping_bookings(vehicle.id, pickup, ret)
    if overlaps:
        db.session.rollback()
        raise ValidationError(
            "Selected dates overlap with an existing reservation for this vehicle.",
            {"dates": "Overlapping reservation exists"},
            status_code=409,
        )

    pickup_location = (
        payload.get("pickup_location").strip()
        if isinstance(payload.get("pickup_location"), str)
        and payload.get("pickup_location").strip()
        else vehicle.location
    )
    return_location = (
        payload.get("return_location").strip()
        if isinstance(payload.get("return_location"), str)
        and payload.get("return_location").strip()
        else pickup_location
    )
    if len(pickup_location) > 120 or len(return_location) > 120:
        db.session.rollback()
        raise ValidationError("Location name must be at most 120 characters.")

    total_days = (ret - pickup).days
    pricing = calculate_rental_pricing(vehicle.daily_rate, total_days)

    booking_ref = f"RS-BK-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{uuid4().hex[:6].upper()}"
    booking = Booking(
        booking_reference=booking_ref,
        user_id=customer_id,
        vehicle_id=vehicle.id,
        pickup_date=pickup,
        return_date=ret,
        pickup_location=pickup_location,
        return_location=return_location,
        daily_rate_snapshot=pricing["daily_rate_snapshot"],
        total_days=pricing["total_days"],
        subtotal=pricing["subtotal"],
        taxes_and_fees=pricing["taxes_and_fees"],
        total_amount=pricing["total_amount"],
        status="pending_payment",
        notes=notes,
    )
    db.session.add(booking)
    db.session.commit()
    return booking


def get_customer_bookings(user: User, status_filter: str | None = None) -> list[Booking]:
    """List bookings owned by the authenticated customer."""
    query = Booking.query.filter(Booking.user_id == user.id)
    if status_filter and status_filter != "all":
        clean_status = status_filter.strip().lower()
        if clean_status not in ALLOWED_BOOKING_STATUSES:
            raise ValidationError("Invalid booking status filter.")
        query = query.filter(Booking.status == clean_status)
    return query.order_by(Booking.created_at.desc(), Booking.id.desc()).all()


def get_booking_for_user(booking_id: int, user: User) -> Booking:
    """Fetch a booking verifying ownership unless the requester is an admin."""
    booking = db.session.get(Booking, booking_id)
    if booking is None:
        raise ValidationError("Booking not found.", status_code=404)
    if user.role != "admin" and booking.user_id != user.id:
        raise ValidationError(
            "You do not have permission to access this booking.", status_code=403
        )
    return booking


def cancel_booking(booking_id: int, user: User) -> Booking:
    """Cancel a booking if policy permits and update any simulated payment to refunded."""
    booking = get_booking_for_user(booking_id, user)
    if booking.status not in CANCELLABLE_STATUSES:
        raise ValidationError(
            f"Bookings in '{booking.status}' status cannot be cancelled.",
            status_code=409,
        )

    for payment in booking.payments:
        if payment.status == "completed":
            payment.status = "refunded"

    booking.status = "cancelled"
    db.session.commit()
    return booking


def list_all_bookings(args: dict) -> dict:
    """Admin paginated list of all customer bookings with search and status filter."""
    query = Booking.query.join(User, Booking.user_id == User.id).join(
        Vehicle, Booking.vehicle_id == Vehicle.id
    )

    status_filter = (args.get("status") or "").strip().lower()
    if status_filter and status_filter != "all":
        if status_filter not in ALLOWED_BOOKING_STATUSES:
            raise ValidationError("Invalid booking status filter.")
        query = query.filter(Booking.status == status_filter)

    search = (args.get("search") or "").strip()
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            or_(
                Booking.booking_reference.ilike(pattern),
                User.full_name.ilike(pattern),
                User.email.ilike(pattern),
                Vehicle.make.ilike(pattern),
                Vehicle.model.ilike(pattern),
                Vehicle.license_plate.ilike(pattern),
            )
        )

    query = query.order_by(Booking.created_at.desc(), Booking.id.desc())

    try:
        page = max(1, int(args.get("page", 1)))
        per_page = min(50, max(1, int(args.get("per_page", 20))))
    except (TypeError, ValueError):
        raise ValidationError("Invalid pagination parameters.")

    total_items = query.count()
    total_pages = max(1, (total_items + per_page - 1) // per_page)
    items = query.offset((page - 1) * per_page).limit(per_page).all()

    return {
        "items": [serialize_booking(b, include_customer=True) for b in items],
        "pagination": {
            "page": page,
            "per_page": per_page,
            "total_items": total_items,
            "total_pages": total_pages,
            "has_next": page < total_pages,
            "has_prev": page > 1,
        },
    }


def admin_update_booking_status(booking_id: int, next_status_raw: str | None) -> Booking:
    """Transition booking status under strict state-machine validation (Admin only)."""
    booking = db.session.get(Booking, booking_id)
    if booking is None:
        raise ValidationError("Booking not found.", status_code=404)

    next_status = (next_status_raw or "").strip().lower()
    if next_status not in ALLOWED_BOOKING_STATUSES:
        raise ValidationError(
            f"status must be one of: {', '.join(sorted(ALLOWED_BOOKING_STATUSES))}."
        )

    allowed_next = ADMIN_STATUS_TRANSITIONS.get(booking.status, set())
    if next_status not in allowed_next:
        raise ValidationError(
            f"Cannot transition booking from '{booking.status}' to '{next_status}'.",
            status_code=409,
        )

    if next_status == "confirmed":
        overlaps = find_overlapping_bookings(
            booking.vehicle_id,
            booking.pickup_date,
            booking.return_date,
            statuses=("confirmed", "active"),
            exclude_booking_id=booking.id,
        )
        if overlaps:
            raise ValidationError(
                "Cannot confirm: another confirmed or active booking overlaps these dates.",
                status_code=409,
            )

    if next_status == "cancelled":
        for payment in booking.payments:
            if payment.status == "completed":
                payment.status = "refunded"

    booking.status = next_status

    # Keep vehicle operational status synchronized for active/completed transitions
    if booking.vehicle and booking.vehicle.status not in {"maintenance", "retired"}:
        if next_status == "active":
            booking.vehicle.status = "rented"
        elif next_status == "completed":
            other_active = (
                Booking.query.filter(
                    and_(
                        Booking.vehicle_id == booking.vehicle_id,
                        Booking.id != booking.id,
                        Booking.status == "active",
                    )
                ).first()
                is not None
            )
            if not other_active:
                booking.vehicle.status = "available"

    db.session.commit()
    return booking
