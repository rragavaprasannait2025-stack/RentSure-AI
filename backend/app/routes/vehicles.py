"""Vehicle discovery and administrator fleet management REST endpoints."""

from pathlib import Path
from flask import Blueprint, request, send_from_directory

from app.models import Vehicle, VehicleImage, db
from app.services.vehicle_service import (
    ALLOWED_STATUSES,
    ValidationError,
    delete_or_retire_vehicle,
    delete_vehicle_image_file,
    get_fleet_summary,
    get_vehicles_upload_dir,
    list_vehicles,
    save_vehicle_image,
    serialize_vehicle,
    serialize_vehicle_image,
    validate_vehicle_payload,
)
from app.utils import error_response, success_response
from app.utils.auth import admin_required, try_get_optional_admin

vehicles_bp = Blueprint("vehicles", __name__)


@vehicles_bp.get("/vehicles")
def get_vehicles():
    """List vehicles with search, filters, sorting, and pagination."""
    admin_user = try_get_optional_admin()
    try:
        result = list_vehicles(request.args, is_admin=admin_user is not None)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)
    return success_response(data=result, message="Vehicles retrieved successfully.")


@vehicles_bp.get("/vehicles/admin/summary")
@admin_required
def get_vehicles_admin_summary():
    """Return fleet inventory statistics (Administrator only)."""
    summary = get_fleet_summary()
    return success_response(
        data=summary, message="Fleet summary retrieved successfully."
    )


@vehicles_bp.get("/vehicles/uploads/<path:filename>")
def serve_vehicle_image(filename: str):
    """Safely serve uploaded vehicle images without path traversal."""
    if not filename or Path(filename).name != filename or ".." in filename:
        return error_response("Invalid image path.", 400)
    upload_dir = get_vehicles_upload_dir()
    target = (upload_dir / filename).resolve()
    if not target.is_relative_to(upload_dir) or not target.is_file():
        return error_response("Vehicle image not found.", 404)
    return send_from_directory(upload_dir, filename)


@vehicles_bp.get("/vehicles/<int:vehicle_id>")
def get_vehicle_detail(vehicle_id: int):
    """Retrieve full specifications and gallery images for a single vehicle."""
    vehicle = db.session.get(Vehicle, vehicle_id)
    if vehicle is None:
        return error_response("Vehicle not found.", 404)

    if vehicle.status == "retired" and try_get_optional_admin() is None:
        return error_response("Vehicle not found.", 404)

    return success_response(
        data={"vehicle": serialize_vehicle(vehicle)},
        message="Vehicle details retrieved successfully.",
    )


@vehicles_bp.post("/vehicles")
@admin_required
def create_vehicle():
    """Create a new vehicle record (Administrator only)."""
    payload = request.get_json(silent=True)
    try:
        cleaned = validate_vehicle_payload(payload)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    vehicle = Vehicle(**cleaned)
    db.session.add(vehicle)
    db.session.commit()
    return success_response(
        data={"vehicle": serialize_vehicle(vehicle)},
        message="Vehicle created successfully.",
        status_code=201,
    )


@vehicles_bp.put("/vehicles/<int:vehicle_id>")
@admin_required
def update_vehicle(vehicle_id: int):
    """Update an existing vehicle record (Administrator only)."""
    vehicle = db.session.get(Vehicle, vehicle_id)
    if vehicle is None:
        return error_response("Vehicle not found.", 404)

    payload = request.get_json(silent=True)
    try:
        cleaned = validate_vehicle_payload(payload, existing_vehicle=vehicle)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    for key, value in cleaned.items():
        setattr(vehicle, key, value)
    db.session.commit()

    return success_response(
        data={"vehicle": serialize_vehicle(vehicle)},
        message="Vehicle updated successfully.",
    )


@vehicles_bp.patch("/vehicles/<int:vehicle_id>/status")
@admin_required
def update_vehicle_status(vehicle_id: int):
    """Update a vehicle's operational status (Administrator only)."""
    vehicle = db.session.get(Vehicle, vehicle_id)
    if vehicle is None:
        return error_response("Vehicle not found.", 404)

    payload = request.get_json(silent=True) or {}
    new_status = (payload.get("status") or "").strip().lower()
    if new_status not in ALLOWED_STATUSES:
        return error_response(
            f"status must be one of: {', '.join(sorted(ALLOWED_STATUSES))}.",
            400,
            {"status": "Invalid operational status"},
        )

    vehicle.status = new_status
    db.session.commit()
    return success_response(
        data={"vehicle": serialize_vehicle(vehicle)},
        message=f"Vehicle status updated to '{new_status}'.",
    )


@vehicles_bp.delete("/vehicles/<int:vehicle_id>")
@admin_required
def remove_vehicle(vehicle_id: int):
    """Delete a vehicle, or safely retire it if historical bookings/inspections exist."""
    vehicle = db.session.get(Vehicle, vehicle_id)
    if vehicle is None:
        return error_response("Vehicle not found.", 404)

    action, updated = delete_or_retire_vehicle(vehicle)
    if action == "retired":
        return success_response(
            data={"action": "retired", "vehicle": serialize_vehicle(updated)},
            message=(
                "Vehicle has linked rental or inspection records and was safely "
                "deactivated to 'retired' status."
            ),
        )
    return success_response(
        data={"action": "deleted", "vehicle_id": vehicle_id},
        message="Vehicle deleted permanently.",
    )


@vehicles_bp.post("/vehicles/<int:vehicle_id>/images")
@admin_required
def upload_vehicle_image(vehicle_id: int):
    """Upload and attach a validated image to a vehicle (Administrator only)."""
    vehicle = db.session.get(Vehicle, vehicle_id)
    if vehicle is None:
        return error_response("Vehicle not found.", 404)

    file = request.files.get("image")
    is_primary_raw = (request.form.get("is_primary") or "").strip().lower()
    make_primary = is_primary_raw in {"true", "1", "yes"}

    try:
        image_record = save_vehicle_image(vehicle, file, make_primary=make_primary)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data={
            "image": serialize_vehicle_image(image_record),
            "vehicle": serialize_vehicle(vehicle),
        },
        message="Vehicle image uploaded successfully.",
        status_code=201,
    )


@vehicles_bp.delete("/vehicles/<int:vehicle_id>/images/<int:image_id>")
@admin_required
def delete_vehicle_image(vehicle_id: int, image_id: int):
    """Remove a vehicle image from the database and local storage (Administrator only)."""
    vehicle = db.session.get(Vehicle, vehicle_id)
    if vehicle is None:
        return error_response("Vehicle not found.", 404)

    image_record = VehicleImage.query.filter_by(
        id=image_id, vehicle_id=vehicle_id
    ).first()
    if image_record is None:
        return error_response("Vehicle image not found.", 404)

    was_primary = image_record.is_primary
    removed_url = image_record.image_url
    db.session.delete(image_record)
    db.session.flush()

    if was_primary:
        replacement = (
            VehicleImage.query.filter_by(vehicle_id=vehicle_id)
            .order_by(VehicleImage.display_order.asc(), VehicleImage.id.asc())
            .first()
        )
        if replacement is not None:
            replacement.is_primary = True

    db.session.commit()
    delete_vehicle_image_file(removed_url)

    return success_response(
        data={"deleted_image_id": image_id, "vehicle": serialize_vehicle(vehicle)},
        message="Vehicle image deleted successfully.",
    )
