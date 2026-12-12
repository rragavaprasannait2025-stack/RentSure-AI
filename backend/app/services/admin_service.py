"""Administrator dashboard analytics, customer directory, and operational reporting services."""

from datetime import date, datetime, time, timezone
from decimal import Decimal
from sqlalchemy import case, func, or_
from sqlalchemy.orm import joinedload

from app.models import Booking, DamageReport, Inspection, Payment, User, Vehicle, db
from app.services.booking_service import serialize_booking
from app.services.inspection_service import serialize_inspection
from app.services.vehicle_service import ValidationError


def _parse_date_range(
    raw_start: str | None, raw_end: str | None
) -> tuple[date | None, date | None]:
    """Parse optional YYYY-MM-DD dashboard date-range query filters."""
    start_val: date | None = None
    end_val: date | None = None

    if raw_start and str(raw_start).strip():
        try:
            start_val = date.fromisoformat(str(raw_start).strip())
        except ValueError:
            raise ValidationError(
                "start_date must use ISO format YYYY-MM-DD.",
                {"start_date": "Invalid YYYY-MM-DD date"},
            )

    if raw_end and str(raw_end).strip():
        try:
            end_val = date.fromisoformat(str(raw_end).strip())
        except ValueError:
            raise ValidationError(
                "end_date must use ISO format YYYY-MM-DD.",
                {"end_date": "Invalid YYYY-MM-DD date"},
            )

    if start_val and end_val and start_val > end_val:
        raise ValidationError(
            "start_date cannot be later than end_date.",
            {"date_range": "start_date must be on or before end_date"},
        )

    return start_val, end_val


def _parse_pagination(args: dict, *, page_key: str = "page", per_page_key: str = "per_page", default_per_page: int = 10, max_per_page: int = 50) -> tuple[int, int]:
    """Validate and parse page and per_page integer query arguments."""
    try:
        page = max(1, int(args.get(page_key, 1)))
        per_page = min(max_per_page, max(1, int(args.get(per_page_key, default_per_page))))
    except (TypeError, ValueError):
        raise ValidationError("Invalid pagination parameters.")
    return page, per_page


def _build_pagination_meta(page: int, per_page: int, total_items: int) -> dict:
    total_pages = max(1, (total_items + per_page - 1) // per_page)
    return {
        "page": page,
        "per_page": per_page,
        "total_items": total_items,
        "total_pages": total_pages,
        "has_next": page < total_pages,
        "has_prev": page > 1,
    }


def _apply_datetime_window(query, column, start_d: date | None, end_d: date | None):
    if start_d is not None:
        start_dt = datetime.combine(start_d, time.min, tzinfo=timezone.utc)
        query = query.filter(column >= start_dt)
    if end_d is not None:
        end_dt = datetime.combine(end_d, time.max, tzinfo=timezone.utc)
        query = query.filter(column <= end_dt)
    return query


def get_admin_dashboard_data(args: dict) -> dict:
    """Aggregate real database metrics, charts, and paginated recent activity for admins."""
    start_date, end_date = _parse_date_range(
        args.get("start_date"), args.get("end_date")
    )
    activity_page, activity_per_page = _parse_pagination(
        args,
        page_key="activity_page",
        per_page_key="activity_per_page",
        default_per_page=5,
        max_per_page=20,
    )

    # 1. Customer metrics (role == 'customer' only; never exposes password hashes/tokens)
    total_customers = (
        db.session.query(func.count(User.id))
        .filter(User.role == "customer")
        .scalar()
        or 0
    )
    active_customers = (
        db.session.query(func.count(User.id))
        .filter(User.role == "customer", User.is_active.is_(True))
        .scalar()
        or 0
    )

    # 2. Fleet metrics (aggregated in two clean grouped queries)
    vehicle_status_rows = (
        db.session.query(Vehicle.status, func.count(Vehicle.id))
        .group_by(Vehicle.status)
        .all()
    )
    vehicle_counts = {
        "available": 0,
        "rented": 0,
        "maintenance": 0,
        "retired": 0,
    }
    for st, count in vehicle_status_rows:
        if st in vehicle_counts:
            vehicle_counts[st] = int(count)
    total_vehicles = sum(vehicle_counts.values())
    unavailable_vehicles = vehicle_counts["rented"] + vehicle_counts["maintenance"]

    category_rows = (
        db.session.query(Vehicle.category, func.count(Vehicle.id))
        .filter(Vehicle.status != "retired")
        .group_by(Vehicle.category)
        .order_by(func.count(Vehicle.id).desc())
        .all()
    )
    vehicle_category_distribution = [
        {"category": cat, "count": int(cnt)} for cat, cnt in category_rows
    ]

    # 3. Booking metrics (scoped by optional created_at date range)
    booking_status_counts = {
        "pending_payment": 0,
        "confirmed": 0,
        "active": 0,
        "completed": 0,
        "cancelled": 0,
        "payment_failed": 0,
    }
    booking_group_q = _apply_datetime_window(
        db.session.query(Booking.status, func.count(Booking.id)),
        Booking.created_at,
        start_date,
        end_date,
    ).group_by(Booking.status)
    for st, cnt in booking_group_q.all():
        if st in booking_status_counts:
            booking_status_counts[st] = int(cnt)
        else:
            booking_status_counts[st] = int(cnt)
    total_bookings = sum(booking_status_counts.values())

    booking_status_distribution = [
        {"status": st, "count": booking_status_counts[st]}
        for st in (
            "pending_payment",
            "confirmed",
            "active",
            "completed",
            "cancelled",
            "payment_failed",
        )
    ]

    # Bookings over time (grouped by date)
    day_expr = func.date(Booking.created_at)
    over_time_q = (
        _apply_datetime_window(
            db.session.query(
                day_expr.label("day"),
                func.count(Booking.id).label("count"),
                func.coalesce(func.sum(Booking.total_amount), 0).label("simulated_volume"),
            ),
            Booking.created_at,
            start_date,
            end_date,
        )
        .group_by(day_expr)
        .order_by(day_expr.asc())
    )
    bookings_over_time = [
        {
            "date": str(row.day),
            "bookings": int(row.count),
            "simulated_booking_total": round(float(row.simulated_volume or 0), 2),
        }
        for row in over_time_q.all()
        if row.day is not None
    ]

    # 4. Simulated payment metrics (strictly labeled as simulated / non-real revenue)
    payment_counts = {
        "completed": 0,
        "failed": 0,
        "refunded": 0,
        "pending": 0,
    }
    payment_totals = {
        "completed": 0.0,
        "failed": 0.0,
        "refunded": 0.0,
        "pending": 0.0,
    }
    payment_group_q = _apply_datetime_window(
        db.session.query(
            Payment.status,
            func.count(Payment.id),
            func.coalesce(func.sum(Payment.amount), 0),
        ),
        Payment.created_at,
        start_date,
        end_date,
    ).group_by(Payment.status)
    for st, cnt, amt in payment_group_q.all():
        payment_counts[st] = int(cnt)
        payment_totals[st] = round(float(amt or 0), 2)

    total_payments = sum(payment_counts.values())
    payment_status_distribution = [
        {
            "status": st,
            "count": payment_counts[st],
            "simulated_amount": payment_totals[st],
        }
        for st in ("completed", "failed", "refunded", "pending")
    ]

    # 5. Condition Passport & Damage Observation metrics
    inspection_counts = {
        "pending_images": 0,
        "submitted": 0,
        "flagged_for_review": 0,
        "fallback_manual_review": 0,
        "cleared": 0,
        "admin_reviewed": 0,
    }
    insp_group_q = _apply_datetime_window(
        db.session.query(Inspection.overall_status, func.count(Inspection.id)),
        Inspection.created_at,
        start_date,
        end_date,
    ).group_by(Inspection.overall_status)
    for st, cnt in insp_group_q.all():
        inspection_counts[st] = int(cnt)

    total_inspections = sum(inspection_counts.values())
    pending_passport_reviews = (
        inspection_counts["submitted"]
        + inspection_counts["flagged_for_review"]
        + inspection_counts["fallback_manual_review"]
    )

    observation_counts = {
        "pending_review": 0,
        "verified_by_admin": 0,
        "dismissed_by_admin": 0,
        "requires_further_evidence": 0,
    }
    obs_group_q = _apply_datetime_window(
        db.session.query(DamageReport.review_status, func.count(DamageReport.id)),
        DamageReport.created_at,
        start_date,
        end_date,
    ).group_by(DamageReport.review_status)
    for st, cnt in obs_group_q.all():
        observation_counts[st] = int(cnt)

    total_observations = sum(observation_counts.values())
    inspection_review_distribution = [
        {"status": st, "count": observation_counts[st]}
        for st in (
            "pending_review",
            "verified_by_admin",
            "dismissed_by_admin",
            "requires_further_evidence",
        )
    ]

    # 6. Paginated Recent Booking Activity
    recent_bookings_q = _apply_datetime_window(
        Booking.query.options(
            joinedload(Booking.user),
            joinedload(Booking.vehicle),
            joinedload(Booking.payments),
        ),
        Booking.created_at,
        start_date,
        end_date,
    ).order_by(Booking.created_at.desc(), Booking.id.desc())

    recent_bookings_total = recent_bookings_q.count()
    recent_bookings_items = (
        recent_bookings_q.offset((activity_page - 1) * activity_per_page)
        .limit(activity_per_page)
        .all()
    )

    # 7. Paginated Recent Inspection Activity
    recent_inspections_q = _apply_datetime_window(
        Inspection.query.options(
            joinedload(Inspection.booking).joinedload(Booking.user),
            joinedload(Inspection.vehicle),
            joinedload(Inspection.images),
            joinedload(Inspection.damage_reports),
        ),
        Inspection.created_at,
        start_date,
        end_date,
    ).order_by(Inspection.created_at.desc(), Inspection.id.desc())

    recent_inspections_total = recent_inspections_q.count()
    recent_inspections_items = (
        recent_inspections_q.offset((activity_page - 1) * activity_per_page)
        .limit(activity_per_page)
        .all()
    )

    return {
        "filters": {
            "start_date": start_date.isoformat() if start_date else None,
            "end_date": end_date.isoformat() if end_date else None,
        },
        "metrics": {
            "customers": {
                "total": int(total_customers),
                "active": int(active_customers),
            },
            "vehicles": {
                "total": total_vehicles,
                "active_available": vehicle_counts["available"],
                "rented": vehicle_counts["rented"],
                "maintenance": vehicle_counts["maintenance"],
                "retired": vehicle_counts["retired"],
                "unavailable": unavailable_vehicles,
            },
            "bookings": {
                "total": total_bookings,
                **booking_status_counts,
            },
            "payments": {
                "is_simulated": True,
                "disclaimer": "Simulated Demo Transactions Only — Not Real Revenue",
                "total_transactions": total_payments,
                "completed_count": payment_counts["completed"],
                "failed_count": payment_counts["failed"],
                "refunded_count": payment_counts["refunded"],
                "pending_count": payment_counts["pending"],
                "completed_simulated_total": payment_totals["completed"],
                "refunded_simulated_total": payment_totals["refunded"],
            },
            "inspections": {
                "total": total_inspections,
                "pending_reviews": pending_passport_reviews,
                "cleared": inspection_counts["cleared"],
                "admin_reviewed": inspection_counts["admin_reviewed"],
                "draft_pending_images": inspection_counts["pending_images"],
                "observations_total": total_observations,
                "observations_pending": observation_counts["pending_review"],
                "observations_verified": observation_counts["verified_by_admin"],
                "observations_dismissed": observation_counts["dismissed_by_admin"],
                "observations_further_evidence": observation_counts[
                    "requires_further_evidence"
                ],
            },
        },
        "charts": {
            "bookings_over_time": bookings_over_time,
            "booking_status_distribution": booking_status_distribution,
            "vehicle_category_distribution": vehicle_category_distribution,
            "payment_status_distribution": payment_status_distribution,
            "inspection_review_distribution": inspection_review_distribution,
        },
        "recent_bookings": {
            "items": [
                serialize_booking(b, include_customer=True)
                for b in recent_bookings_items
            ],
            "pagination": _build_pagination_meta(
                activity_page, activity_per_page, recent_bookings_total
            ),
        },
        "recent_inspections": {
            "items": [
                serialize_inspection(i, include_customer=True)
                for i in recent_inspections_items
            ],
            "pagination": _build_pagination_meta(
                activity_page, activity_per_page, recent_inspections_total
            ),
        },
    }


def list_admin_customers(args: dict) -> dict:
    """Return paginated customer directory with booking counts and safe account status."""
    page, per_page = _parse_pagination(args, default_per_page=15, max_per_page=50)

    booking_stats_subq = (
        db.session.query(
            Booking.user_id.label("user_id"),
            func.count(Booking.id).label("booking_count"),
            func.max(Booking.created_at).label("last_booking_at"),
            func.coalesce(
                func.sum(
                    case(
                        (
                            Booking.status.in_(("confirmed", "active", "completed")),
                            Booking.total_amount,
                        ),
                        else_=Decimal("0.00"),
                    )
                ),
                Decimal("0.00"),
            ).label("simulated_booking_total"),
        )
        .group_by(Booking.user_id)
        .subquery()
    )

    booking_count_col = func.coalesce(booking_stats_subq.c.booking_count, 0)
    last_booking_col = booking_stats_subq.c.last_booking_at
    sim_total_col = func.coalesce(
        booking_stats_subq.c.simulated_booking_total, Decimal("0.00")
    )

    query = (
        db.session.query(
            User,
            booking_count_col.label("booking_count"),
            last_booking_col.label("last_booking_at"),
            sim_total_col.label("simulated_booking_total"),
        )
        .outerjoin(booking_stats_subq, User.id == booking_stats_subq.c.user_id)
        .filter(User.role == "customer")
    )

    status_filter = (args.get("status") or "").strip().lower()
    if status_filter and status_filter != "all":
        if status_filter == "active":
            query = query.filter(User.is_active.is_(True))
        elif status_filter == "inactive":
            query = query.filter(User.is_active.is_(False))
        else:
            raise ValidationError("status filter must be all, active, or inactive.")

    search = (args.get("search") or "").strip()
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            or_(
                User.full_name.ilike(pattern),
                User.email.ilike(pattern),
                User.phone.ilike(pattern),
            )
        )

    sort_by = (args.get("sort_by") or "created_at").strip().lower()
    sort_order = (args.get("sort_order") or "desc").strip().lower()
    sort_map = {
        "created_at": User.created_at,
        "full_name": User.full_name,
        "booking_count": booking_count_col,
    }
    if sort_by not in sort_map:
        raise ValidationError(
            "sort_by must be one of: created_at, full_name, booking_count."
        )
    order_col = sort_map[sort_by]
    if sort_order == "asc":
        query = query.order_by(order_col.asc(), User.id.asc())
    else:
        query = query.order_by(order_col.desc(), User.id.desc())

    total_items = query.count()
    rows = query.offset((page - 1) * per_page).limit(per_page).all()

    items = []
    for user, b_count, last_b_at, sim_total in rows:
        items.append(
            {
                "id": user.id,
                "full_name": user.full_name,
                "email": user.email,
                "phone": user.phone,
                "role": user.role,
                "is_active": user.is_active,
                "booking_count": int(b_count or 0),
                "last_booking_at": (
                    last_b_at.isoformat() if hasattr(last_b_at, "isoformat") and last_b_at else last_b_at
                ),
                "simulated_booking_total": round(float(sim_total or 0), 2),
                "created_at": user.created_at.isoformat() if user.created_at else None,
            }
        )

    return {
        "items": items,
        "pagination": _build_pagination_meta(page, per_page, total_items),
    }


def get_admin_customer_detail(customer_id: int) -> dict:
    """Return safe profile details and booking history for one registered customer."""
    user = db.session.get(User, customer_id)
    if user is None or user.role != "customer":
        raise ValidationError("Customer account not found.", status_code=404)

    bookings = (
        Booking.query.options(
            joinedload(Booking.vehicle),
            joinedload(Booking.payments),
        )
        .filter(Booking.user_id == user.id)
        .order_by(Booking.created_at.desc(), Booking.id.desc())
        .limit(25)
        .all()
    )

    inspections_count = (
        db.session.query(func.count(Inspection.id))
        .join(Booking, Inspection.booking_id == Booking.id)
        .filter(Booking.user_id == user.id)
        .scalar()
        or 0
    )

    total_bookings_count = (
        db.session.query(func.count(Booking.id))
        .filter(Booking.user_id == user.id)
        .scalar()
        or 0
    )

    return {
        "customer": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "phone": user.phone,
            "role": user.role,
            "is_active": user.is_active,
            "created_at": user.created_at.isoformat() if user.created_at else None,
            "booking_count": int(total_bookings_count),
            "inspections_count": int(inspections_count),
        },
        "bookings": [serialize_booking(b) for b in bookings],
    }
