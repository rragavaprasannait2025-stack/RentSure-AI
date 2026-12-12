"""Validation, query, serialization, and image management services for vehicles."""

from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
from pathlib import Path
from uuid import uuid4
from flask import current_app
from sqlalchemy import asc, desc, func, or_
from werkzeug.datastructures import FileStorage

from app.models import Booking, DamageReport, Inspection, Vehicle, VehicleImage, db

ALLOWED_CATEGORIES = {
    "sedan",
    "suv",
    "hatchback",
    "electric",
    "hybrid",
    "luxury",
    "van",
    "truck",
}
ALLOWED_TRANSMISSIONS = {"automatic", "manual"}
ALLOWED_FUEL_TYPES = {"petrol", "diesel", "hybrid", "electric"}
ALLOWED_STATUSES = {"available", "rented", "maintenance", "retired"}

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_IMAGE_MIME_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_IMAGE_FILE_BYTES = 5 * 1024 * 1024  # 5 MB per image


class ValidationError(ValueError):
    """Domain validation error carrying field-level details."""

    def __init__(self, message: str, details: dict | None = None, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.details = details or {}
        self.status_code = status_code


def serialize_vehicle_image(image: VehicleImage) -> dict:
    """Serialize a VehicleImage ORM object into JSON-safe dict."""
    return {
        "id": image.id,
        "vehicle_id": image.vehicle_id,
        "image_url": image.image_url,
        "is_primary": image.is_primary,
        "display_order": image.display_order,
        "created_at": image.created_at.isoformat() if image.created_at else None,
    }


def serialize_vehicle(vehicle: Vehicle) -> dict:
    """Serialize a Vehicle ORM object including ordered images."""
    images = [serialize_vehicle_image(img) for img in vehicle.images]
    primary_image = next((img["image_url"] for img in images if img["is_primary"]), None)
    if not primary_image and images:
        primary_image = images[0]["image_url"]

    return {
        "id": vehicle.id,
        "make": vehicle.make,
        "model": vehicle.model,
        "year": vehicle.year,
        "license_plate": vehicle.license_plate,
        "vin": vehicle.vin,
        "category": vehicle.category,
        "transmission": vehicle.transmission,
        "fuel_type": vehicle.fuel_type,
        "seats": vehicle.seats,
        "daily_rate": float(vehicle.daily_rate),
        "mileage": vehicle.mileage,
        "location": vehicle.location,
        "status": vehicle.status,
        "description": vehicle.description,
        "features": vehicle.features_json if isinstance(vehicle.features_json, list) else [],
        "primary_image_url": primary_image,
        "images": images,
        "created_at": vehicle.created_at.isoformat() if vehicle.created_at else None,
        "updated_at": vehicle.updated_at.isoformat() if vehicle.updated_at else None,
    }


def _parse_int(value, field: str, min_val: int, max_val: int) -> int:
    try:
        parsed = int(value)
    except (TypeError, ValueError):
        raise ValidationError(f"{field} must be a valid integer.", {field: "Invalid integer"})
    if parsed < min_val or parsed > max_val:
        raise ValidationError(
            f"{field} must be between {min_val} and {max_val}.",
            {field: f"Out of range ({min_val}-{max_val})"},
        )
    return parsed


def _parse_daily_rate(value) -> Decimal:
    try:
        rate = Decimal(str(value)).quantize(Decimal("0.01"))
    except (InvalidOperation, TypeError, ValueError):
        raise ValidationError(
            "daily_rate must be a valid monetary amount.",
            {"daily_rate": "Invalid decimal amount"},
        )
    if rate <= Decimal("0.00") or rate > Decimal("10000.00"):
        raise ValidationError(
            "daily_rate must be greater than 0 and at most 10000.00.",
            {"daily_rate": "Must be between 0.01 and 10000.00"},
        )
    return rate


def validate_vehicle_payload(data: dict, *, existing_vehicle: Vehicle | None = None) -> dict:
    """Validate and normalize vehicle create/update payloads."""
    if not isinstance(data, dict):
        raise ValidationError("Request body must be a JSON object.")

    errors: dict[str, str] = {}
    max_year = datetime.now(timezone.utc).year + 2

    def req_str(key: str, max_len: int) -> str:
        raw = data.get(key)
        val = raw.strip() if isinstance(raw, str) else ""
        if not val:
            errors[key] = f"{key} is required."
        elif len(val) > max_len:
            errors[key] = f"{key} must be at most {max_len} characters."
        return val

    make = req_str("make", 80)
    model = req_str("model", 80)
    license_plate = req_str("license_plate", 32).upper()
    location = req_str("location", 120)

    raw_vin = data.get("vin")
    vin = raw_vin.strip().upper() if isinstance(raw_vin, str) and raw_vin.strip() else None
    if vin and len(vin) > 64:
        errors["vin"] = "vin must be at most 64 characters."

    category = (data.get("category") or "").strip().lower()
    if category not in ALLOWED_CATEGORIES:
        errors["category"] = f"category must be one of: {', '.join(sorted(ALLOWED_CATEGORIES))}."

    transmission = (data.get("transmission") or "automatic").strip().lower()
    if transmission not in ALLOWED_TRANSMISSIONS:
        errors["transmission"] = (
            f"transmission must be one of: {', '.join(sorted(ALLOWED_TRANSMISSIONS))}."
        )

    fuel_type = (data.get("fuel_type") or "petrol").strip().lower()
    if fuel_type not in ALLOWED_FUEL_TYPES:
        errors["fuel_type"] = (
            f"fuel_type must be one of: {', '.join(sorted(ALLOWED_FUEL_TYPES))}."
        )

    status = (data.get("status") or (existing_vehicle.status if existing_vehicle else "available")).strip().lower()
    if status not in ALLOWED_STATUSES:
        errors["status"] = f"status must be one of: {', '.join(sorted(ALLOWED_STATUSES))}."

    year = None
    try:
        year = _parse_int(data.get("year"), "year", 1990, max_year)
    except ValidationError as exc:
        errors["year"] = exc.message

    seats = None
    try:
        seats = _parse_int(data.get("seats", 5), "seats", 1, 15)
    except ValidationError as exc:
        errors["seats"] = exc.message

    mileage = 0
    try:
        mileage = _parse_int(data.get("mileage", 0), "mileage", 0, 2000000)
    except ValidationError as exc:
        errors["mileage"] = exc.message

    daily_rate = None
    try:
        daily_rate = _parse_daily_rate(data.get("daily_rate"))
    except ValidationError as exc:
        errors["daily_rate"] = exc.message

    raw_features = data.get("features", [])
    if raw_features is None:
        features: list[str] = []
    elif isinstance(raw_features, list):
        features = []
        for item in raw_features:
            if isinstance(item, str) and item.strip():
                clean_item = item.strip()[:80]
                if clean_item not in features:
                    features.append(clean_item)
    else:
        errors["features"] = "features must be a list of strings."
        features = []

    raw_desc = data.get("description")
    description = raw_desc.strip() if isinstance(raw_desc, str) and raw_desc.strip() else None

    if errors:
        raise ValidationError("Vehicle validation failed.", errors, status_code=400)

    # Check uniqueness for license_plate and optional vin
    plate_q = Vehicle.query.filter(func.upper(Vehicle.license_plate) == license_plate)
    if existing_vehicle is not None:
        plate_q = plate_q.filter(Vehicle.id != existing_vehicle.id)
    if plate_q.first() is not None:
        raise ValidationError(
            "A vehicle with this license_plate already exists.",
            {"license_plate": "Duplicate license_plate"},
            status_code=409,
        )

    if vin:
        vin_q = Vehicle.query.filter(func.upper(Vehicle.vin) == vin)
        if existing_vehicle is not None:
            vin_q = vin_q.filter(Vehicle.id != existing_vehicle.id)
        if vin_q.first() is not None:
            raise ValidationError(
                "A vehicle with this VIN already exists.",
                {"vin": "Duplicate VIN"},
                status_code=409,
            )

    return {
        "make": make,
        "model": model,
        "year": year,
        "license_plate": license_plate,
        "vin": vin,
        "category": category,
        "transmission": transmission,
        "fuel_type": fuel_type,
        "seats": seats,
        "daily_rate": daily_rate,
        "mileage": mileage,
        "location": location,
        "status": status,
        "description": description,
        "features_json": features,
    }


def list_vehicles(args: dict, *, is_admin: bool = False) -> dict:
    """Query vehicles with search, filtering, sorting, and pagination."""
    query = Vehicle.query

    status_filter = (args.get("status") or "").strip().lower()
    include_retired = (args.get("include_retired") or "").strip().lower() == "true"

    if status_filter:
        if status_filter not in ALLOWED_STATUSES:
            raise ValidationError(
                f"Invalid status filter. Must be one of: {', '.join(sorted(ALLOWED_STATUSES))}."
            )
        if status_filter == "retired" and not is_admin:
            raise ValidationError("Only administrators can query retired vehicles.", status_code=403)
        query = query.filter(Vehicle.status == status_filter)
    elif not (is_admin and include_retired):
        query = query.filter(Vehicle.status != "retired")

    search = (args.get("search") or "").strip()
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            or_(
                Vehicle.make.ilike(pattern),
                Vehicle.model.ilike(pattern),
                Vehicle.location.ilike(pattern),
                Vehicle.category.ilike(pattern),
                Vehicle.description.ilike(pattern),
            )
        )

    category = (args.get("category") or "").strip().lower()
    if category and category != "all":
        query = query.filter(Vehicle.category == category)

    transmission = (args.get("transmission") or "").strip().lower()
    if transmission and transmission != "all":
        query = query.filter(Vehicle.transmission == transmission)

    fuel_type = (args.get("fuel_type") or "").strip().lower()
    if fuel_type and fuel_type != "all":
        query = query.filter(Vehicle.fuel_type == fuel_type)

    location = (args.get("location") or "").strip()
    if location:
        query = query.filter(Vehicle.location.ilike(f"%{location}%"))

    if args.get("min_seats") not in (None, ""):
        min_seats = _parse_int(args.get("min_seats"), "min_seats", 1, 15)
        query = query.filter(Vehicle.seats >= min_seats)

    if args.get("min_price") not in (None, ""):
        min_price = _parse_daily_rate(args.get("min_price"))
        query = query.filter(Vehicle.daily_rate >= min_price)

    if args.get("max_price") not in (None, ""):
        max_price = _parse_daily_rate(args.get("max_price"))
        query = query.filter(Vehicle.daily_rate <= max_price)

    sort_by = (args.get("sort_by") or "created_at").strip().lower()
    sort_order = (args.get("sort_order") or "").strip().lower()

    sort_columns = {
        "created_at": Vehicle.created_at,
        "daily_rate": Vehicle.daily_rate,
        "year": Vehicle.year,
        "seats": Vehicle.seats,
        "make": Vehicle.make,
    }
    sort_col = sort_columns.get(sort_by)
    if sort_col is None:
        raise ValidationError(
            f"sort_by must be one of: {', '.join(sorted(sort_columns.keys()))}."
        )

    if not sort_order:
        sort_order = "asc" if sort_by in {"daily_rate", "make"} else "desc"
    if sort_order not in {"asc", "desc"}:
        raise ValidationError("sort_order must be 'asc' or 'desc'.")

    order_expr = asc(sort_col) if sort_order == "asc" else desc(sort_col)
    query = query.order_by(order_expr, asc(Vehicle.id))

    page = _parse_int(args.get("page", 1), "page", 1, 10000)
    per_page = _parse_int(args.get("per_page", 9), "per_page", 1, 50)

    total_items = query.count()
    total_pages = max(1, (total_items + per_page - 1) // per_page)
    items = query.offset((page - 1) * per_page).limit(per_page).all()

    # Available filter facets from active catalog
    facet_rows = (
        db.session.query(Vehicle.location, Vehicle.category)
        .filter(Vehicle.status != "retired")
        .all()
    )
    locations = sorted({row[0] for row in facet_rows if row[0]})
    categories = sorted({row[1] for row in facet_rows if row[1]})

    return {
        "items": [serialize_vehicle(v) for v in items],
        "pagination": {
            "page": page,
            "per_page": per_page,
            "total_items": total_items,
            "total_pages": total_pages,
            "has_next": page < total_pages,
            "has_prev": page > 1,
        },
        "facets": {
            "locations": locations,
            "categories": categories,
        },
    }


def get_fleet_summary() -> dict:
    """Return operational fleet statistics for administrators."""
    rows = db.session.query(Vehicle.status, func.count(Vehicle.id)).group_by(Vehicle.status).all()
    counts = {status: 0 for status in ALLOWED_STATUSES}
    for status_name, count in rows:
        counts[status_name] = count

    avg_rate_row = (
        db.session.query(func.avg(Vehicle.daily_rate))
        .filter(Vehicle.status != "retired")
        .scalar()
    )

    return {
        "total": sum(counts.values()),
        "available": counts["available"],
        "rented": counts["rented"],
        "maintenance": counts["maintenance"],
        "retired": counts["retired"],
        "average_daily_rate": round(float(avg_rate_row), 2) if avg_rate_row else 0.0,
    }


def _has_valid_image_magic_bytes(header: bytes, ext: str) -> bool:
    """Verify file header magic bytes match the declared image extension."""
    if ext in {".jpg", ".jpeg"}:
        return header.startswith(b"\xff\xd8\xff")
    if ext == ".png":
        return header.startswith(b"\x89PNG\r\n\x1a\n")
    if ext == ".webp":
        return len(header) >= 12 and header[:4] == b"RIFF" and header[8:12] == b"WEBP"
    return False


def get_vehicles_upload_dir() -> Path:
    """Return resolved upload directory for vehicle images."""
    upload_dir = Path(current_app.config["UPLOAD_FOLDER"]) / "vehicles"
    upload_dir.mkdir(parents=True, exist_ok=True)
    return upload_dir.resolve()


def save_vehicle_image(
    vehicle: Vehicle, file: FileStorage, *, make_primary: bool = False
) -> VehicleImage:
    """Validate and persist a vehicle image file and its VehicleImage row."""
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
            "Image file exceeds the 5 MB per-file limit.",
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

    upload_dir = get_vehicles_upload_dir()
    unique_filename = f"veh_{vehicle.id}_{uuid4().hex[:12]}{ext}"
    dest_path = (upload_dir / unique_filename).resolve()
    if not dest_path.is_relative_to(upload_dir):
        raise ValidationError("Unsafe upload path rejected.", status_code=400)

    file.save(dest_path)

    existing_count = len(vehicle.images)
    should_be_primary = make_primary or existing_count == 0
    if should_be_primary:
        for img in vehicle.images:
            img.is_primary = False

    next_order = max((img.display_order for img in vehicle.images), default=-1) + 1
    image_record = VehicleImage(
        vehicle_id=vehicle.id,
        image_url=f"/api/vehicles/uploads/{unique_filename}",
        is_primary=should_be_primary,
        display_order=next_order,
    )
    db.session.add(image_record)
    db.session.commit()
    return image_record


def delete_vehicle_image_file(image_url: str) -> None:
    """Safely remove a locally uploaded vehicle image file if present."""
    prefix = "/api/vehicles/uploads/"
    if not image_url.startswith(prefix):
        return
    filename = image_url[len(prefix) :]
    if Path(filename).name != filename:
        return
    upload_dir = get_vehicles_upload_dir()
    target = (upload_dir / filename).resolve()
    if target.is_relative_to(upload_dir) and target.is_file():
        target.unlink()


def delete_or_retire_vehicle(vehicle: Vehicle) -> tuple[str, Vehicle | None]:
    """Delete a vehicle with no history, or retire it safely if records exist."""
    has_bookings = (
        db.session.query(Booking.id).filter(Booking.vehicle_id == vehicle.id).first()
        is not None
    )
    has_inspections = (
        db.session.query(Inspection.id)
        .filter(Inspection.vehicle_id == vehicle.id)
        .first()
        is not None
    )
    has_damage_reports = (
        db.session.query(DamageReport.id)
        .filter(DamageReport.vehicle_id == vehicle.id)
        .first()
        is not None
    )

    if has_bookings or has_inspections or has_damage_reports:
        vehicle.status = "retired"
        db.session.commit()
        return "retired", vehicle

    image_urls = [img.image_url for img in vehicle.images]
    db.session.delete(vehicle)
    db.session.commit()
    for url in image_urls:
        delete_vehicle_image_file(url)
    return "deleted", None
