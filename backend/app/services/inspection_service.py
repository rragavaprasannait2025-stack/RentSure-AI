"""Vehicle Condition Passport inspection, pairing, AI analysis, and review services."""

from datetime import datetime, timezone
from pathlib import Path
import re
from uuid import uuid4
from flask import current_app
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from werkzeug.datastructures import FileStorage

from app.ai import compare_inspection_images
from app.models import Booking, DamageReport, Inspection, InspectionImage, User, Vehicle, db
from app.services.vehicle_service import (
    ALLOWED_IMAGE_EXTENSIONS,
    ALLOWED_IMAGE_MIME_TYPES,
    MAX_IMAGE_FILE_BYTES,
    ValidationError,
    _has_valid_image_magic_bytes,
)

REQUIRED_ANGLES = (
    "front",
    "rear",
    "left_side",
    "right_side",
    "front_left",
    "front_right",
)
OPTIONAL_ANGLES = ("dashboard_interior",)
ALLOWED_ANGLES = set(REQUIRED_ANGLES) | set(OPTIONAL_ANGLES)

ANGLE_LABELS_DISPLAY = {
    "front": "Front",
    "rear": "Rear",
    "left_side": "Left Side",
    "right_side": "Right Side",
    "front_left": "Front-Left",
    "front_right": "Front-Right",
    "dashboard_interior": "Dashboard / Interior",
}

ALLOWED_STAGES = {"pre_rental", "post_rental"}
ALLOWED_REVIEW_STATUSES = {
    "pending_review",
    "verified_by_admin",
    "dismissed_by_admin",
    "requires_further_evidence",
}

OBSERVATION_LABEL = "Potential damage observation - requires human verification"
REPORT_FAIRNESS_DISCLAIMER = (
    "AI-generated observations are preliminary visual assessments and do not "
    "independently establish when damage occurred or who is responsible. "
    "Human review is required."
)

HTML_TAG_REGEX = re.compile(r"<[^>]+>")


def sanitize_text_note(raw_text: str | None, max_len: int = 2000) -> str | None:
    """Strip HTML tags and control chars from user/admin text notes."""
    if not isinstance(raw_text, str):
        return None
    cleaned = HTML_TAG_REGEX.sub("", raw_text)
    cleaned = "".join(ch for ch in cleaned if ch == "\n" or ch == "\t" or ord(ch) >= 32)
    cleaned = cleaned.strip()
    return cleaned[:max_len] if cleaned else None


def get_inspections_upload_root() -> Path:
    """Return resolved private upload root for inspection images."""
    root = Path(current_app.config["UPLOAD_FOLDER"]) / "inspections"
    root.mkdir(parents=True, exist_ok=True)
    return root.resolve()


def resolve_inspection_image_file(image: InspectionImage) -> Path | None:
    """Resolve stored inspection image path safely inside upload root."""
    root = get_inspections_upload_root()
    candidate = (root / image.file_path).resolve()
    if not candidate.is_relative_to(root) or not candidate.is_file():
        return None
    return candidate


def serialize_inspection_image(image: InspectionImage) -> dict:
    """Serialize inspection image metadata without exposing local filesystem paths."""
    return {
        "id": image.id,
        "inspection_id": image.inspection_id,
        "image_stage": image.image_stage,
        "angle_label": image.angle_label,
        "angle_display": ANGLE_LABELS_DISPLAY.get(image.angle_label, image.angle_label),
        "image_url": f"/api/inspections/{image.inspection_id}/images/{image.id}/file",
        "mime_type": image.mime_type,
        "file_size_bytes": image.file_size_bytes,
        "uploaded_by_user_id": image.uploaded_by_user_id,
        "created_at": image.created_at.isoformat() if image.created_at else None,
    }


def serialize_damage_report(report: DamageReport) -> dict:
    """Serialize a preliminary AI damage observation and its human review audit fields."""
    meta = report.bounding_box_json if isinstance(report.bounding_box_json, dict) else {}
    return {
        "id": report.id,
        "observation_id": meta.get("observation_id", f"obs-{report.id}"),
        "inspection_id": report.inspection_id,
        "booking_id": report.booking_id,
        "vehicle_id": report.vehicle_id,
        "angle": report.vehicle_zone,
        "angle_display": ANGLE_LABELS_DISPLAY.get(report.vehicle_zone, report.vehicle_zone),
        "observation_type": report.damage_type,
        "severity": report.severity,
        "ai_observation_label": report.ai_observation_label,
        "description": report.ai_description,
        "confidence_level": meta.get("confidence_level", "insufficient"),
        "evidence_explanation": meta.get("evidence_explanation", ""),
        "comparison_limitations": meta.get("comparison_limitations", ""),
        "requires_human_review": True,
        "before_image_id": report.before_image_id,
        "after_image_id": report.after_image_id,
        "before_image_url": (
            f"/api/inspections/{report.before_image.inspection_id}/images/{report.before_image_id}/file"
            if report.before_image
            else None
        ),
        "after_image_url": (
            f"/api/inspections/{report.after_image.inspection_id}/images/{report.after_image_id}/file"
            if report.after_image
            else None
        ),
        "review_status": report.review_status,
        "reviewed_by_admin_id": report.reviewed_by_admin_id,
        "reviewed_by_admin_name": (
            report.reviewed_by_admin.full_name if report.reviewed_by_admin else None
        ),
        "admin_notes": report.admin_notes,
        "reviewed_at": report.reviewed_at.isoformat() if report.reviewed_at else None,
        "created_at": report.created_at.isoformat() if report.created_at else None,
        "updated_at": report.updated_at.isoformat() if report.updated_at else None,
    }


def build_angle_pairs(
    pre_inspection: Inspection | None, post_inspection: Inspection | None
) -> dict:
    """Pair before and after inspection images by angle label and flag missing sides."""
    before_by_angle: dict[str, InspectionImage] = {}
    if pre_inspection:
        for img in pre_inspection.images:
            before_by_angle[img.angle_label] = img

    after_by_angle: dict[str, InspectionImage] = {}
    if post_inspection:
        for img in post_inspection.images:
            after_by_angle[img.angle_label] = img

    ordered_angles = list(REQUIRED_ANGLES) + list(OPTIONAL_ANGLES)
    pairs: list[dict] = []
    missing_angles: list[str] = []

    for angle in ordered_angles:
        b_img = before_by_angle.get(angle)
        a_img = after_by_angle.get(angle)
        is_required = angle in REQUIRED_ANGLES

        if not is_required and not b_img and not a_img:
            continue

        is_matched = b_img is not None and a_img is not None
        if not is_matched:
            missing_angles.append(angle)

        pairs.append(
            {
                "angle": angle,
                "angle_display": ANGLE_LABELS_DISPLAY.get(angle, angle),
                "required": is_required,
                "is_matched": is_matched,
                "before_image": serialize_inspection_image(b_img) if b_img else None,
                "after_image": serialize_inspection_image(a_img) if a_img else None,
            }
        )

    return {
        "angle_pairs": pairs,
        "missing_angles": missing_angles,
        "matched_count": sum(1 for p in pairs if p["is_matched"]),
    }


def serialize_inspection(
    inspection: Inspection, *, include_customer: bool = False
) -> dict:
    """Serialize inspection session, images, angle pairing, and observations."""
    pre_inspection = None
    post_inspection = None
    if inspection.inspection_stage == "post_rental":
        post_inspection = inspection
        pre_inspection = Inspection.query.filter_by(
            booking_id=inspection.booking_id, inspection_stage="pre_rental"
        ).first()
    else:
        pre_inspection = inspection
        post_inspection = Inspection.query.filter_by(
            booking_id=inspection.booking_id, inspection_stage="post_rental"
        ).first()

    pairing = build_angle_pairs(pre_inspection, post_inspection)
    uploaded_angles = {img.angle_label for img in inspection.images}
    missing_required_uploads = [
        ang for ang in REQUIRED_ANGLES if ang not in uploaded_angles
    ]

    ai_meta = (
        inspection.ai_metadata_json
        if isinstance(inspection.ai_metadata_json, dict)
        else {}
    )

    payload = {
        "id": inspection.id,
        "booking_id": inspection.booking_id,
        "booking_reference": (
            inspection.booking.booking_reference if inspection.booking else None
        ),
        "booking_status": inspection.booking.status if inspection.booking else None,
        "vehicle_id": inspection.vehicle_id,
        "vehicle": (
            {
                "id": inspection.vehicle.id,
                "make": inspection.vehicle.make,
                "model": inspection.vehicle.model,
                "year": inspection.vehicle.year,
                "license_plate": inspection.vehicle.license_plate,
                "location": inspection.vehicle.location,
            }
            if inspection.vehicle
            else None
        ),
        "inspector_user_id": inspection.inspector_user_id,
        "inspection_stage": inspection.inspection_stage,
        "odometer_reading": inspection.odometer_reading,
        "fuel_level": inspection.fuel_level,
        "overall_status": inspection.overall_status,
        "is_editable": inspection.overall_status == "pending_images",
        "can_submit": (
            inspection.overall_status == "pending_images"
            and len(missing_required_uploads) == 0
        ),
        "can_analyze": (
            inspection.inspection_stage == "post_rental"
            and inspection.overall_status in {"submitted", "fallback_manual_review"}
            and pre_inspection is not None
            and pre_inspection.overall_status != "pending_images"
        ),
        "missing_required_angles": missing_required_uploads,
        "required_angles": list(REQUIRED_ANGLES),
        "optional_angles": list(OPTIONAL_ANGLES),
        "ai_summary": inspection.ai_summary,
        "ai_service_status": inspection.ai_service_status,
        "comparison_limitations": ai_meta.get("comparison_limitations", []),
        "notes": inspection.notes,
        "admin_notes": inspection.admin_notes,
        "inspected_at": (
            inspection.inspected_at.isoformat() if inspection.inspected_at else None
        ),
        "created_at": (
            inspection.created_at.isoformat() if inspection.created_at else None
        ),
        "updated_at": (
            inspection.updated_at.isoformat() if inspection.updated_at else None
        ),
        "images": [
            serialize_inspection_image(img)
            for img in sorted(inspection.images, key=lambda i: i.id)
        ],
        "paired_comparison": pairing,
        "damage_reports": [
            serialize_damage_report(r)
            for r in sorted(inspection.damage_reports, key=lambda d: d.id)
        ],
        "pre_rental_inspection_id": pre_inspection.id if pre_inspection else None,
        "post_rental_inspection_id": post_inspection.id if post_inspection else None,
    }

    if include_customer and inspection.booking and inspection.booking.user:
        cust = inspection.booking.user
        payload["customer"] = {
            "id": cust.id,
            "full_name": cust.full_name,
            "email": cust.email,
        }

    return payload


def _verify_inspection_access(inspection: Inspection, user: User) -> None:
    """Enforce booking ownership unless the requester is an active admin."""
    if user.role == "admin":
        return
    if not inspection.booking or inspection.booking.user_id != user.id:
        raise ValidationError(
            "You do not have permission to access this inspection.", status_code=403
        )


def get_inspection_for_user(inspection_id: int, user: User) -> Inspection:
    """Fetch an inspection enforcing booking ownership or admin role."""
    inspection = db.session.get(Inspection, inspection_id)
    if inspection is None:
        raise ValidationError("Inspection not found.", status_code=404)
    _verify_inspection_access(inspection, user)
    return inspection


def create_inspection(user: User, payload: dict) -> Inspection:
    """Start a pre_rental or post_rental inspection for a confirmed/active booking."""
    if not isinstance(payload, dict):
        raise ValidationError("Request body must be a JSON object.")

    try:
        booking_id = int(payload.get("booking_id"))
    except (TypeError, ValueError):
        raise ValidationError(
            "A valid booking_id is required.", {"booking_id": "Invalid booking_id"}
        )

    stage = (payload.get("inspection_stage") or "").strip().lower()
    if stage not in ALLOWED_STAGES:
        raise ValidationError(
            "inspection_stage must be 'pre_rental' or 'post_rental'.",
            {"inspection_stage": "Invalid stage"},
        )

    booking = db.session.get(Booking, booking_id)
    if booking is None:
        raise ValidationError("Booking not found.", status_code=404)
    if user.role != "admin" and booking.user_id != user.id:
        raise ValidationError(
            "You do not have permission to inspect this booking.", status_code=403
        )

    eligible_statuses = (
        {"confirmed", "active"}
        if stage == "pre_rental"
        else {"confirmed", "active", "completed"}
    )
    if booking.status not in eligible_statuses:
        raise ValidationError(
            f"Cannot start '{stage}' inspection while booking is '{booking.status}'.",
            status_code=409,
        )

    existing = Inspection.query.filter_by(
        booking_id=booking.id, inspection_stage=stage
    ).first()
    if existing is not None:
        raise ValidationError(
            f"A '{stage}' inspection already exists for this booking.",
            {"existing_inspection_id": existing.id},
            status_code=409,
        )

    if stage == "post_rental":
        pre = Inspection.query.filter_by(
            booking_id=booking.id, inspection_stage="pre_rental"
        ).first()
        if pre is None or pre.overall_status == "pending_images":
            raise ValidationError(
                "Submit the pre-rental ('before') inspection before starting post-rental inspection.",
                status_code=409,
            )

    odometer = None
    if payload.get("odometer_reading") not in (None, ""):
        try:
            odometer = int(payload.get("odometer_reading"))
            if odometer < 0 or odometer > 2000000:
                raise ValueError
        except (TypeError, ValueError):
            raise ValidationError(
                "odometer_reading must be a positive integer.",
                {"odometer_reading": "Invalid odometer"},
            )

    fuel_level = sanitize_text_note(payload.get("fuel_level"), max_len=32)
    notes = sanitize_text_note(payload.get("notes"), max_len=1000)

    inspection = Inspection(
        booking_id=booking.id,
        vehicle_id=booking.vehicle_id,
        inspector_user_id=user.id,
        inspection_stage=stage,
        odometer_reading=odometer,
        fuel_level=fuel_level,
        overall_status="pending_images",
        ai_service_status="not_run",
        notes=notes,
    )
    db.session.add(inspection)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        raise ValidationError(
            f"A '{stage}' inspection already exists for this booking.", status_code=409
        )
    return inspection


def list_user_inspections(user: User, args: dict) -> list[Inspection]:
    """List inspections belonging to the authenticated user (or all for admin)."""
    query = Inspection.query.join(Booking, Inspection.booking_id == Booking.id)
    if user.role != "admin":
        query = query.filter(Booking.user_id == user.id)

    if args.get("booking_id"):
        try:
            query = query.filter(Inspection.booking_id == int(args.get("booking_id")))
        except ValueError:
            raise ValidationError("Invalid booking_id filter.")

    stage = (args.get("inspection_stage") or "").strip().lower()
    if stage and stage != "all":
        if stage not in ALLOWED_STAGES:
            raise ValidationError("Invalid inspection_stage filter.")
        query = query.filter(Inspection.inspection_stage == stage)

    return query.order_by(Inspection.created_at.desc(), Inspection.id.desc()).all()


def save_inspection_image(
    inspection: Inspection,
    user: User,
    file: FileStorage | None,
    angle_raw: str | None,
    *,
    replace_existing: bool = True,
) -> InspectionImage:
    """Validate and persist a before/after inspection photograph."""
    _verify_inspection_access(inspection, user)
    if inspection.overall_status != "pending_images":
        raise ValidationError(
            "Inspection has already been submitted and images can no longer be modified.",
            status_code=409,
        )

    angle = (angle_raw or "").strip().lower()
    if angle not in ALLOWED_ANGLES:
        raise ValidationError(
            f"angle_label must be one of: {', '.join(sorted(ALLOWED_ANGLES))}.",
            {"angle_label": "Invalid angle"},
        )

    if file is None or not file.filename:
        raise ValidationError("An image file is required.", {"image": "No file provided"})

    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise ValidationError(
            "Unsupported image extension. Allowed: .jpg, .jpeg, .png, .webp.",
            {"image": "Invalid file extension"},
        )

    if file.mimetype not in ALLOWED_IMAGE_MIME_TYPES:
        raise ValidationError(
            "Unsupported image MIME type. Allowed: image/jpeg, image/png, image/webp.",
            {"image": "Invalid MIME type"},
        )

    stream = file.stream
    stream.seek(0, 2)
    size_bytes = stream.tell()
    stream.seek(0)

    if size_bytes <= 0:
        raise ValidationError("Uploaded image file is empty.", {"image": "Empty file"})
    if size_bytes > MAX_IMAGE_FILE_BYTES:
        raise ValidationError(
            "Inspection photo exceeds the 5 MB per-file limit.",
            {"image": "File exceeds 5 MB"},
            status_code=413,
        )

    header = stream.read(16)
    stream.seek(0)
    if not _has_valid_image_magic_bytes(header, ext):
        raise ValidationError(
            "Image file contents do not match a valid JPEG, PNG, or WebP file.",
            {"image": "Invalid image file signature"},
        )

    image_stage = "before" if inspection.inspection_stage == "pre_rental" else "after"
    root = get_inspections_upload_root()
    rel_dir = Path(f"booking_{inspection.booking_id}") / f"insp_{inspection.id}"
    abs_dir = (root / rel_dir).resolve()
    if not abs_dir.is_relative_to(root):
        raise ValidationError("Unsafe upload path rejected.", status_code=400)
    abs_dir.mkdir(parents=True, exist_ok=True)

    unique_filename = f"{image_stage}_{angle}_{uuid4().hex[:12]}{ext}"
    abs_file = (abs_dir / unique_filename).resolve()
    if not abs_file.is_relative_to(root):
        raise ValidationError("Unsafe file destination rejected.", status_code=400)

    # Replace existing image for the same angle if editable
    existing_for_angle = InspectionImage.query.filter_by(
        inspection_id=inspection.id, angle_label=angle
    ).all()
    if existing_for_angle and not replace_existing:
        raise ValidationError(
            f"An image for angle '{angle}' already exists on this inspection.",
            status_code=409,
        )

    file.save(abs_file)
    rel_path = (rel_dir / unique_filename).as_posix()

    old_paths: list[Path] = []
    for old in existing_for_angle:
        resolved_old = resolve_inspection_image_file(old)
        if resolved_old:
            old_paths.append(resolved_old)
        db.session.delete(old)

    new_image = InspectionImage(
        inspection_id=inspection.id,
        image_stage=image_stage,
        angle_label=angle,
        file_path=rel_path,
        mime_type=file.mimetype,
        file_size_bytes=size_bytes,
        uploaded_by_user_id=user.id,
    )
    db.session.add(new_image)
    db.session.commit()

    for old_path in old_paths:
        if old_path.is_file():
            old_path.unlink()

    return new_image


def delete_inspection_image(
    inspection: Inspection, image_id: int, user: User
) -> None:
    """Remove an inspection image only while the inspection is editable."""
    _verify_inspection_access(inspection, user)
    if inspection.overall_status != "pending_images":
        raise ValidationError(
            "Inspection is submitted; images cannot be deleted.", status_code=409
        )

    image = InspectionImage.query.filter_by(
        id=image_id, inspection_id=inspection.id
    ).first()
    if image is None:
        raise ValidationError("Inspection image not found.", status_code=404)

    file_on_disk = resolve_inspection_image_file(image)
    db.session.delete(image)
    db.session.commit()

    if file_on_disk and file_on_disk.is_file():
        file_on_disk.unlink()


def submit_inspection(
    inspection: Inspection, user: User, payload: dict | None = None
) -> Inspection:
    """Validate required angles and lock inspection as submitted."""
    _verify_inspection_access(inspection, user)
    if inspection.overall_status != "pending_images":
        raise ValidationError(
            f"Inspection cannot be submitted from '{inspection.overall_status}' status.",
            status_code=409,
        )

    payload = payload if isinstance(payload, dict) else {}
    if payload.get("odometer_reading") not in (None, ""):
        try:
            odo = int(payload.get("odometer_reading"))
            if odo < 0 or odo > 2000000:
                raise ValueError
            inspection.odometer_reading = odo
        except (TypeError, ValueError):
            raise ValidationError("odometer_reading must be a valid positive integer.")
    if "fuel_level" in payload:
        inspection.fuel_level = sanitize_text_note(payload.get("fuel_level"), max_len=32)
    if "notes" in payload:
        inspection.notes = sanitize_text_note(payload.get("notes"), max_len=1000)

    uploaded_angles = {img.angle_label for img in inspection.images}
    missing = [ang for ang in REQUIRED_ANGLES if ang not in uploaded_angles]
    if missing:
        raise ValidationError(
            "All 6 required vehicle angle photographs must be uploaded before submission.",
            {"missing_required_angles": missing},
            status_code=400,
        )

    inspection.overall_status = "submitted"
    inspection.inspected_at = datetime.now(timezone.utc)
    db.session.commit()
    return inspection


def analyze_post_rental_inspection(inspection: Inspection, user: User) -> Inspection:
    """Pair before/after photographs and run Gemini AI comparison with graceful fallback."""
    _verify_inspection_access(inspection, user)
    if inspection.inspection_stage != "post_rental":
        raise ValidationError(
            "AI before/after comparison can only run on post_rental inspections.",
            status_code=400,
        )

    if inspection.overall_status not in {"submitted", "fallback_manual_review"}:
        raise ValidationError(
            f"Inspection must be submitted before analysis (current status: '{inspection.overall_status}').",
            status_code=409,
        )

    pre_inspection = Inspection.query.filter_by(
        booking_id=inspection.booking_id, inspection_stage="pre_rental"
    ).first()
    if pre_inspection is None or pre_inspection.overall_status == "pending_images":
        raise ValidationError(
            "A submitted pre-rental ('before') inspection is required before comparison.",
            status_code=409,
        )

    before_by_angle = {img.angle_label: img for img in pre_inspection.images}
    after_by_angle = {img.angle_label: img for img in inspection.images}

    paired_inputs: list[dict] = []
    missing_angles: list[str] = []
    for angle in list(REQUIRED_ANGLES) + list(OPTIONAL_ANGLES):
        b_img = before_by_angle.get(angle)
        a_img = after_by_angle.get(angle)
        if b_img and a_img:
            b_path = resolve_inspection_image_file(b_img)
            a_path = resolve_inspection_image_file(a_img)
            if b_path and a_path:
                paired_inputs.append(
                    {
                        "angle": angle,
                        "before_image_id": b_img.id,
                        "after_image_id": a_img.id,
                        "before_path": b_path,
                        "after_path": a_path,
                        "before_mime": b_img.mime_type or "image/jpeg",
                        "after_mime": a_img.mime_type or "image/jpeg",
                    }
                )
        elif b_img or a_img or angle in REQUIRED_ANGLES:
            missing_angles.append(angle)

    vehicle_label = (
        f"{inspection.vehicle.year} {inspection.vehicle.make} {inspection.vehicle.model}"
        if inspection.vehicle
        else f"Vehicle #{inspection.vehicle_id}"
    )

    ai_result = compare_inspection_images(paired_inputs, missing_angles, vehicle_label)

    # Clear unreviewed AI observations only when re-running after fallback
    for existing_report in list(inspection.damage_reports):
        if existing_report.review_status == "pending_review":
            db.session.delete(existing_report)
    db.session.flush()

    created_count = 0
    for obs in ai_result.get("observations", []):
        report = DamageReport(
            inspection_id=inspection.id,
            booking_id=inspection.booking_id,
            vehicle_id=inspection.vehicle_id,
            before_image_id=obs["before_image_id"],
            after_image_id=obs["after_image_id"],
            damage_type=obs["observation_type"],
            vehicle_zone=obs["angle"],
            severity=obs["severity"],
            ai_confidence=None,  # Never fabricate numeric percentages
            ai_observation_label=OBSERVATION_LABEL,
            ai_description=obs["description"],
            bounding_box_json={
                "observation_id": obs["observation_id"],
                "confidence_level": obs["confidence_level"],
                "evidence_explanation": obs["evidence_explanation"],
                "comparison_limitations": obs["comparison_limitations"],
                "requires_human_review": True,
            },
            review_status="pending_review",
        )
        db.session.add(report)
        created_count += 1

    inspection.ai_service_status = ai_result["service_status"]
    inspection.ai_summary = ai_result["summary"]
    inspection.ai_metadata_json = {
        "comparison_limitations": ai_result.get("comparison_limitations", []),
        "missing_angles": missing_angles,
        "matched_angles": [p["angle"] for p in paired_inputs],
        "analyzed_at": datetime.now(timezone.utc).isoformat(),
    }

    if not ai_result["available"]:
        inspection.overall_status = "fallback_manual_review"
    elif created_count > 0:
        inspection.overall_status = "flagged_for_review"
    else:
        inspection.overall_status = "cleared"

    db.session.commit()
    return inspection


def build_inspection_report(inspection: Inspection, user: User) -> dict:
    """Build full Condition Passport report with mandatory fairness disclaimer."""
    _verify_inspection_access(inspection, user)
    serialized = serialize_inspection(
        inspection, include_customer=(user.role == "admin")
    )

    pre = (
        Inspection.query.filter_by(
            booking_id=inspection.booking_id, inspection_stage="pre_rental"
        ).first()
    )
    post = (
        Inspection.query.filter_by(
            booking_id=inspection.booking_id, inspection_stage="post_rental"
        ).first()
    )

    reports = serialized["damage_reports"]
    review_counts = {status: 0 for status in ALLOWED_REVIEW_STATUSES}
    for r in reports:
        st = r["review_status"]
        review_counts[st] = review_counts.get(st, 0) + 1

    return {
        "report_generated_at": datetime.now(timezone.utc).isoformat(),
        "disclaimer": REPORT_FAIRNESS_DISCLAIMER,
        "inspection": serialized,
        "phases": {
            "pre_rental": (
                {
                    "id": pre.id,
                    "overall_status": pre.overall_status,
                    "inspected_at": pre.inspected_at.isoformat() if pre.inspected_at else None,
                    "odometer_reading": pre.odometer_reading,
                    "fuel_level": pre.fuel_level,
                    "images_count": len(pre.images),
                }
                if pre
                else None
            ),
            "post_rental": (
                {
                    "id": post.id,
                    "overall_status": post.overall_status,
                    "inspected_at": post.inspected_at.isoformat() if post.inspected_at else None,
                    "odometer_reading": post.odometer_reading,
                    "fuel_level": post.fuel_level,
                    "images_count": len(post.images),
                }
                if post
                else None
            ),
        },
        "review_summary": {
            "total_observations": len(reports),
            "counts": review_counts,
            "final_status": serialized["overall_status"],
        },
    }


def list_admin_inspections(args: dict) -> dict:
    """Paginated administrator inspection list with status, stage, and search filters."""
    query = (
        Inspection.query.join(Booking, Inspection.booking_id == Booking.id)
        .join(User, Booking.user_id == User.id)
        .join(Vehicle, Inspection.vehicle_id == Vehicle.id)
    )

    status_filter = (args.get("status") or "").strip().lower()
    if status_filter and status_filter != "all":
        query = query.filter(Inspection.overall_status == status_filter)

    stage_filter = (args.get("stage") or "").strip().lower()
    if stage_filter and stage_filter != "all":
        if stage_filter not in ALLOWED_STAGES:
            raise ValidationError("Invalid stage filter.")
        query = query.filter(Inspection.inspection_stage == stage_filter)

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

    query = query.order_by(Inspection.created_at.desc(), Inspection.id.desc())

    try:
        page = max(1, int(args.get("page", 1)))
        per_page = min(50, max(1, int(args.get("per_page", 20))))
    except (TypeError, ValueError):
        raise ValidationError("Invalid pagination parameters.")

    total_items = query.count()
    total_pages = max(1, (total_items + per_page - 1) // per_page)
    items = query.offset((page - 1) * per_page).limit(per_page).all()

    return {
        "items": [serialize_inspection(i, include_customer=True) for i in items],
        "pagination": {
            "page": page,
            "per_page": per_page,
            "total_items": total_items,
            "total_pages": total_pages,
            "has_next": page < total_pages,
            "has_prev": page > 1,
        },
    }


def review_damage_report(report_id: int, admin_user: User, payload: dict) -> DamageReport:
    """Record human administrator review decision on a preliminary AI observation."""
    report = db.session.get(DamageReport, report_id)
    if report is None:
        raise ValidationError("Damage observation report not found.", status_code=404)

    if not isinstance(payload, dict):
        raise ValidationError("Request body must be a JSON object.")

    new_status = (payload.get("review_status") or "").strip().lower()
    if new_status not in ALLOWED_REVIEW_STATUSES:
        raise ValidationError(
            f"review_status must be one of: {', '.join(sorted(ALLOWED_REVIEW_STATUSES))}.",
            {"review_status": "Invalid review_status"},
        )

    sanitized_notes = sanitize_text_note(payload.get("admin_notes"), max_len=2000)

    report.review_status = new_status
    report.reviewed_by_admin_id = admin_user.id
    report.admin_notes = sanitized_notes
    report.reviewed_at = datetime.now(timezone.utc)

    # Recalculate parent inspection overall_status without ever touching Payment/Booking
    inspection = report.inspection
    if inspection:
        all_reports = list(inspection.damage_reports)
        has_open = any(
            r.review_status in {"pending_review", "requires_further_evidence"}
            for r in all_reports
        )
        inspection.overall_status = "flagged_for_review" if has_open else "admin_reviewed"

    db.session.commit()
    return report


def save_admin_inspection_notes(
    inspection_id: int, admin_user: User, payload: dict
) -> Inspection:
    """Save sanitized administrator review notes and optional manual status resolution."""
    inspection = db.session.get(Inspection, inspection_id)
    if inspection is None:
        raise ValidationError("Inspection not found.", status_code=404)

    if not isinstance(payload, dict):
        raise ValidationError("Request body must be a JSON object.")

    notes = sanitize_text_note(payload.get("admin_notes"), max_len=2000)
    if notes is None:
        raise ValidationError(
            "admin_notes is required.", {"admin_notes": "Notes cannot be empty"}
        )

    timestamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    entry = f"[{timestamp} · {admin_user.full_name}] {notes}"
    inspection.admin_notes = (
        f"{inspection.admin_notes}\n{entry}" if inspection.admin_notes else entry
    )

    requested_status = (payload.get("overall_status") or "").strip().lower()
    if requested_status:
        if requested_status not in {"cleared", "flagged_for_review", "admin_reviewed"}:
            raise ValidationError(
                "overall_status override must be cleared, flagged_for_review, or admin_reviewed."
            )
        inspection.overall_status = requested_status

    db.session.commit()
    return inspection
