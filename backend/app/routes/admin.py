"""Administrator dashboard analytics and customer directory endpoints."""

from flask import Blueprint, request

from app.services.admin_service import (
    get_admin_customer_detail,
    get_admin_dashboard_data,
    list_admin_customers,
)
from app.services.vehicle_service import ValidationError
from app.utils import error_response, success_response
from app.utils.auth import admin_required

admin_bp = Blueprint("admin", __name__)


@admin_bp.get("/admin/dashboard")
@admin_required
def get_dashboard():
    """Return aggregated platform metrics, chart datasets, and recent activity (Admin only)."""
    try:
        data = get_admin_dashboard_data(request.args)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data=data,
        message="Administrator dashboard metrics retrieved successfully.",
    )


@admin_bp.get("/admin/customers")
@admin_required
def get_customers():
    """Return paginated customer directory with booking counts (Admin only)."""
    try:
        data = list_admin_customers(request.args)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data=data,
        message="Registered customers retrieved successfully.",
    )


@admin_bp.get("/admin/customers/<int:customer_id>")
@admin_required
def get_customer_detail(customer_id: int):
    """Return safe profile details and booking history for a customer (Admin only)."""
    try:
        data = get_admin_customer_detail(customer_id)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data=data,
        message="Customer details retrieved successfully.",
    )
