"""AI Vehicle Condition Passport & Damage Review REST endpoints."""

from flask import Blueprint, g, request, send_file

from app.models import InspectionImage, db
from app.services.inspection_service import (
    analyze_post_rental_inspection,
    build_inspection_report,
    create_inspection,
    delete_inspection_image,
    get_inspection_for_user,
    list_admin_inspections,
    list_user_inspections,
    resolve_inspection_image_file,
    review_damage_report,
    save_admin_inspection_notes,
    save_inspection_image,
    serialize_damage_report,
    serialize_inspection,
    serialize_inspection_image,
    submit_inspection,
)
from app.services.vehicle_service import ValidationError
from app.utils import error_response, success_response
from app.utils.auth import admin_required, auth_required

inspections_bp = Blueprint("inspections", __name__)


@inspections_bp.post("/inspections")
@auth_required
def post_inspection():
    """Start a pre_rental or post_rental inspection for an owned booking."""
    payload = request.get_json(silent=True)
    try:
        inspection = create_inspection(g.current_user, payload)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data={"inspection": serialize_inspection(inspection)},
        message=f"{inspection.inspection_stage} inspection initialized.",
        status_code=201,
    )


@inspections_bp.get("/inspections")
@auth_required
def get_inspections():
    """List inspections belonging to the authenticated user (or all for admin)."""
    try:
        items = list_user_inspections(g.current_user, request.args)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data={"items": [serialize_inspection(i) for i in items]},
        message="Inspections retrieved successfully.",
    )


@inspections_bp.get("/inspections/admin/all")
@admin_required
def admin_get_inspections():
    """Paginated administrator inspection list."""
    try:
        result = list_admin_inspections(request.args)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data=result, message="Admin inspections retrieved successfully."
    )


@inspections_bp.get("/inspections/admin/<int:inspection_id>")
@admin_required
def admin_get_inspection_detail(inspection_id: int):
    """Retrieve full inspection details including customer info (Administrator only)."""
    try:
        inspection = get_inspection_for_user(inspection_id, g.current_user)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data={"inspection": serialize_inspection(inspection, include_customer=True)},
        message="Admin inspection details retrieved.",
    )


@inspections_bp.patch("/inspections/admin/damage-reports/<int:report_id>/review")
@admin_required
def admin_review_damage_report(report_id: int):
    """Human administrator review decision on a preliminary AI observation."""
    payload = request.get_json(silent=True)
    try:
        report = review_damage_report(report_id, g.current_user, payload)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data={
            "damage_report": serialize_damage_report(report),
            "inspection": serialize_inspection(report.inspection, include_customer=True),
        },
        message="Damage observation review recorded.",
    )


@inspections_bp.post("/inspections/admin/<int:inspection_id>/notes")
@admin_required
def admin_add_inspection_notes(inspection_id: int):
    """Add sanitized administrator notes and optional manual status resolution."""
    payload = request.get_json(silent=True)
    try:
        inspection = save_admin_inspection_notes(inspection_id, g.current_user, payload)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data={"inspection": serialize_inspection(inspection, include_customer=True)},
        message="Administrator notes saved.",
    )


@inspections_bp.get("/inspections/<int:inspection_id>")
@auth_required
def get_inspection_detail(inspection_id: int):
    """Retrieve inspection details enforcing booking ownership."""
    try:
        inspection = get_inspection_for_user(inspection_id, g.current_user)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data={
            "inspection": serialize_inspection(
                inspection, include_customer=(g.current_user.role == "admin")
            )
        },
        message="Inspection details retrieved.",
    )


@inspections_bp.post("/inspections/<int:inspection_id>/images")
@auth_required
def post_inspection_image(inspection_id: int):
    """Upload or replace an inspection angle photograph while editable."""
    try:
        inspection = get_inspection_for_user(inspection_id, g.current_user)
        replace_flag = (request.form.get("replace") or "true").strip().lower() in {
            "true",
            "1",
            "yes",
        }
        img = save_inspection_image(
            inspection,
            g.current_user,
            request.files.get("image"),
            request.form.get("angle_label"),
            replace_existing=replace_flag,
        )
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data={
            "image": serialize_inspection_image(img),
            "inspection": serialize_inspection(inspection),
        },
        message="Inspection photograph saved.",
        status_code=201,
    )


@inspections_bp.get("/inspections/<int:inspection_id>/images/<int:image_id>/file")
@auth_required
def get_protected_inspection_image(inspection_id: int, image_id: int):
    """Serve an inspection image only to the booking owner or an administrator."""
    try:
        inspection = get_inspection_for_user(inspection_id, g.current_user)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    image = InspectionImage.query.filter_by(
        id=image_id, inspection_id=inspection.id
    ).first()
    if image is None:
        return error_response("Inspection image not found.", 404)

    resolved = resolve_inspection_image_file(image)
    if resolved is None:
        return error_response("Inspection image file is missing.", 404)

    return send_file(resolved, mimetype=image.mime_type or "image/jpeg")


@inspections_bp.delete("/inspections/<int:inspection_id>/images/<int:image_id>")
@auth_required
def delete_protected_inspection_image(inspection_id: int, image_id: int):
    """Delete an inspection image while the inspection is editable."""
    try:
        inspection = get_inspection_for_user(inspection_id, g.current_user)
        delete_inspection_image(inspection, image_id, g.current_user)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data={"inspection": serialize_inspection(inspection)},
        message="Inspection photograph removed.",
    )


@inspections_bp.post("/inspections/<int:inspection_id>/submit")
@auth_required
def post_submit_inspection(inspection_id: int):
    """Submit and lock an inspection once all 6 required angles are uploaded."""
    payload = request.get_json(silent=True) or {}
    try:
        inspection = get_inspection_for_user(inspection_id, g.current_user)
        submitted = submit_inspection(inspection, g.current_user, payload)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data={"inspection": serialize_inspection(submitted)},
        message="Inspection submitted and locked.",
    )


@inspections_bp.post("/inspections/<int:inspection_id>/analyze")
@auth_required
def post_analyze_inspection(inspection_id: int):
    """Run server-side Gemini before/after comparison on a submitted post_rental inspection."""
    try:
        inspection = get_inspection_for_user(inspection_id, g.current_user)
        analyzed = analyze_post_rental_inspection(inspection, g.current_user)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data={"inspection": serialize_inspection(analyzed)},
        message=(
            "AI comparison completed. All observations require human verification."
            if analyzed.ai_service_status == "completed"
            else "AI service unavailable; manual administrator review is required."
        ),
    )


@inspections_bp.get("/inspections/<int:inspection_id>/report")
@auth_required
def get_inspection_report(inspection_id: int):
    """Retrieve the complete Vehicle Condition Passport report."""
    try:
        inspection = get_inspection_for_user(inspection_id, g.current_user)
        report = build_inspection_report(inspection, g.current_user)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data=report, message="Condition Passport report generated."
    )
