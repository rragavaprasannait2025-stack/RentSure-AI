"""Idempotent development seed data and isolated CLI admin token helper."""

import argparse
from decimal import Decimal
import os
import secrets
from flask_jwt_extended import create_access_token
from werkzeug.security import generate_password_hash

from app.models import User, Vehicle, db

INITIAL_VEHICLES = [
    {
        "make": "Toyota",
        "model": "Corolla Hybrid",
        "year": 2025,
        "license_plate": "RS-HYB-101",
        "vin": "JTDBR32E050100101",
        "category": "sedan",
        "transmission": "automatic",
        "fuel_type": "hybrid",
        "seats": 5,
        "daily_rate": Decimal("58.00"),
        "mileage": 11400,
        "location": "Downtown Hub",
        "status": "available",
        "description": (
            "Fuel-efficient hybrid sedan ideal for campus commutes and city "
            "errands, equipped with baseline Condition Passport coverage."
        ),
        "features_json": ["Apple CarPlay", "Lane Keep Assist", "Backup Camera", "Adaptive Cruise"],
    },
    {
        "make": "Hyundai",
        "model": "Ioniq 5",
        "year": 2025,
        "license_plate": "RS-EV-202",
        "vin": "KM8KR4AE5SU200202",
        "category": "electric",
        "transmission": "automatic",
        "fuel_type": "electric",
        "seats": 5,
        "daily_rate": Decimal("84.00"),
        "mileage": 6200,
        "location": "Airport Terminal",
        "status": "available",
        "description": (
            "Zero-emission crossover with ultra-fast DC charging, spacious flat-floor "
            "cabin, and 360-degree camera parking support."
        ),
        "features_json": ["Fast Charging", "360° Camera", "Heat Pump", "Wireless Charging"],
    },
    {
        "make": "Mazda",
        "model": "CX-5 Touring",
        "year": 2024,
        "license_plate": "RS-SUV-303",
        "vin": "JM3KFBCM8R0300303",
        "category": "suv",
        "transmission": "automatic",
        "fuel_type": "petrol",
        "seats": 5,
        "daily_rate": Decimal("72.00"),
        "mileage": 19800,
        "location": "University District",
        "status": "available",
        "description": (
            "All-wheel-drive compact SUV suited for weekend trips and extra luggage "
            "with full pre- and post-rental Condition Passport logs."
        ),
        "features_json": ["AWD", "Blind-Spot Monitor", "Power Liftgate", "Dual-Zone Climate"],
    },
    {
        "make": "Volkswagen",
        "model": "Golf TSI",
        "year": 2024,
        "license_plate": "RS-HB-404",
        "vin": "WVWZZZCDZRW400404",
        "category": "hatchback",
        "transmission": "manual",
        "fuel_type": "petrol",
        "seats": 5,
        "daily_rate": Decimal("46.00"),
        "mileage": 24100,
        "location": "Downtown Hub",
        "status": "available",
        "description": (
            "Nimble 6-speed manual hatchback offering low daily rates and effortless "
            "urban parking."
        ),
        "features_json": ["Compact Footprint", "USB-C Fast Charge", "Eco Mode", "Rear Sensors"],
    },
    {
        "make": "BMW",
        "model": "330i Executive",
        "year": 2025,
        "license_plate": "RS-LUX-505",
        "vin": "WBA5R1C07SF500505",
        "category": "luxury",
        "transmission": "automatic",
        "fuel_type": "petrol",
        "seats": 5,
        "daily_rate": Decimal("118.00"),
        "mileage": 4900,
        "location": "Airport Terminal",
        "status": "rented",
        "description": (
            "Executive sport sedan for business travel featuring leather seating, "
            "heads-up display, and digital key support."
        ),
        "features_json": ["Leather Interior", "Heads-Up Display", "Park Assist", "Heated Seats"],
    },
    {
        "make": "Kia",
        "model": "Carnival LX",
        "year": 2024,
        "license_plate": "RS-VAN-606",
        "vin": "KNDNB5H37R6600606",
        "category": "van",
        "transmission": "automatic",
        "fuel_type": "petrol",
        "seats": 7,
        "daily_rate": Decimal("95.00"),
        "mileage": 27400,
        "location": "Central Station",
        "status": "maintenance",
        "description": (
            "Seven-passenger family MPV with dual sliding doors and generous cargo "
            "capacity for group travel."
        ),
        "features_json": ["7-Seat Cabin", "Dual Sliding Doors", "Rear Climate", "Roof Rails"],
    },
]


def seed_vehicles_if_empty() -> int:
    """Populate initial vehicles into SQLite only when the vehicles table is empty."""
    if db.session.query(Vehicle.id).first() is not None:
        return 0
    for item in INITIAL_VEHICLES:
        db.session.add(Vehicle(**item))
    db.session.commit()
    return len(INITIAL_VEHICLES)


def ensure_dev_admin_and_token(
    email: str = "admin@rentsure.ai", password: str | None = None
) -> tuple[User, str, str | None]:
    """Create or fetch a local development administrator and mint a JWT.

    Uses DEV_ADMIN_PASSWORD env var or generates a one-time random password
    when creating a new development admin user (never hardcodes passwords).
    """
    admin = User.query.filter_by(email=email).first()
    generated_password: str | None = None
    if admin is None:
        raw_pw = password or os.getenv("DEV_ADMIN_PASSWORD") or secrets.token_urlsafe(12)
        if not password and not os.getenv("DEV_ADMIN_PASSWORD"):
            generated_password = raw_pw
        admin = User(
            full_name="RentSure Fleet Admin",
            email=email,
            password_hash=generate_password_hash(raw_pw, method="scrypt"),
            role="admin",
            is_active=True,
        )
        db.session.add(admin)
        db.session.commit()
    elif admin.role != "admin":
        admin.role = "admin"
        db.session.commit()

    token = create_access_token(identity=str(admin.id))
    return admin, token, generated_password


def main() -> None:
    from app import create_app

    parser = argparse.ArgumentParser(description="RentSure AI database seed helper")
    parser.add_argument(
        "--mint-dev-admin-token",
        action="store_true",
        help="Ensure dev admin user exists and print a development JWT.",
    )
    parser.add_argument("--admin-email", default="admin@rentsure.ai")
    parser.add_argument("--admin-password", default=None)
    args = parser.parse_args()

    app = create_app("development")
    with app.app_context():
        inserted = seed_vehicles_if_empty()
        print(f"Seeded vehicles: {inserted}")
        if args.mint_dev_admin_token:
            admin, token, generated_pw = ensure_dev_admin_and_token(
                email=args.admin_email, password=args.admin_password
            )
            print(f"Dev Admin: {admin.email} (id={admin.id})")
            if generated_pw:
                print(f"Generated One-Time Password: {generated_pw}")
            print(f"Bearer JWT: {token}")


if __name__ == "__main__":
    main()
