"""Foundation smoke tests for RentSure AI backend, health check, and DB schema."""

from datetime import date
from decimal import Decimal
import pytest
from sqlalchemy.exc import IntegrityError

from app import create_app
from app.ai import get_ai_service_status, graceful_fallback_response
from app.models import (
    Booking,
    ChatMessage,
    DamageReport,
    Inspection,
    InspectionImage,
    Notification,
    Payment,
    User,
    Vehicle,
    VehicleImage,
    db,
)

EXPECTED_TABLES = {
    "users",
    "vehicles",
    "vehicle_images",
    "bookings",
    "payments",
    "inspections",
    "inspection_images",
    "damage_reports",
    "chat_messages",
    "notifications",
}


@pytest.fixture()
def app():
    app = create_app("testing")
    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()


def test_api_index(client):
    response = client.get("/api/")
    assert response.status_code == 200
    payload = response.get_json()
    assert payload["success"] is True
    assert payload["data"]["service"] == "RentSure AI"


def test_health_endpoint_reports_all_tables(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    payload = response.get_json()
    assert payload["success"] is True
    data = payload["data"]
    assert data["status"] == "healthy"
    assert data["database"]["status"] == "connected"
    assert data["database"]["dialect"] == "sqlite"
    assert EXPECTED_TABLES.issubset(set(data["database"]["tables"]))


def test_database_models_and_relationships(app):
    with app.app_context():
        customer = User(
            full_name="Amina Patel",
            email="amina@example.com",
            password_hash="hashed-password-placeholder",
            role="customer",
        )
        admin = User(
            full_name="Fleet Admin",
            email="admin@rentsure.ai",
            password_hash="hashed-admin-placeholder",
            role="admin",
        )
        vehicle = Vehicle(
            make="Toyota",
            model="Corolla Hybrid",
            year=2025,
            license_plate="RS-2025-HYB",
            category="sedan",
            daily_rate=Decimal("58.00"),
            location="Downtown Hub",
        )
        db.session.add_all([customer, admin, vehicle])
        db.session.flush()

        vehicle_image = VehicleImage(
            vehicle_id=vehicle.id,
            image_url="/uploads/vehicles/corolla-front.jpg",
            is_primary=True,
        )
        booking = Booking(
            booking_reference="RS-BK-1001",
            user_id=customer.id,
            vehicle_id=vehicle.id,
            pickup_date=date(2026, 12, 15),
            return_date=date(2026, 12, 18),
            pickup_location="Downtown Hub",
            return_location="Downtown Hub",
            daily_rate_snapshot=Decimal("58.00"),
            total_days=3,
            subtotal=Decimal("174.00"),
            taxes_and_fees=Decimal("17.40"),
            total_amount=Decimal("191.40"),
            status="confirmed",
        )
        db.session.add_all([vehicle_image, booking])
        db.session.flush()

        payment = Payment(
            booking_id=booking.id,
            user_id=customer.id,
            amount=Decimal("191.40"),
            transaction_reference="SIM-TX-1001",
            status="completed",
            is_simulated=True,
        )
        inspection = Inspection(
            booking_id=booking.id,
            vehicle_id=vehicle.id,
            inspector_user_id=admin.id,
            inspection_stage="post_rental",
            overall_status="flagged_for_review",
        )
        db.session.add_all([payment, inspection])
        db.session.flush()

        before_img = InspectionImage(
            inspection_id=inspection.id,
            image_stage="before",
            angle_label="front",
            file_path="uploads/inspections/before-front.jpg",
            uploaded_by_user_id=customer.id,
        )
        after_img = InspectionImage(
            inspection_id=inspection.id,
            image_stage="after",
            angle_label="front",
            file_path="uploads/inspections/after-front.jpg",
            uploaded_by_user_id=customer.id,
        )
        db.session.add_all([before_img, after_img])
        db.session.flush()

        damage_report = DamageReport(
            inspection_id=inspection.id,
            booking_id=booking.id,
            vehicle_id=vehicle.id,
            before_image_id=before_img.id,
            after_image_id=after_img.id,
            damage_type="surface_scratch",
            vehicle_zone="front_bumper",
            severity="minor",
            ai_confidence=0.82,
            reviewed_by_admin_id=admin.id,
            review_status="pending_review",
        )
        chat_msg = ChatMessage(
            user_id=customer.id,
            session_id="sess-1001",
            sender_role="user",
            message_text="Which hybrid sedan fits a 3-day city trip?",
        )
        notification = Notification(
            user_id=admin.id,
            title="Damage observation requires review",
            message="Booking RS-BK-1001 has a pending observation.",
            notification_type="damage_review",
            related_entity_type="damage_report",
        )
        db.session.add_all([damage_report, chat_msg, notification])
        db.session.commit()

        assert len(customer.bookings) == 1
        assert len(vehicle.images) == 1
        assert len(inspection.images) == 2
        assert damage_report.before_image.image_stage == "before"
        assert damage_report.after_image.image_stage == "after"
        assert "requires human verification" in damage_report.ai_observation_label.lower()


def test_sqlite_foreign_key_constraints_enforced(app):
    with app.app_context():
        orphan_booking = Booking(
            booking_reference="RS-BK-ORPHAN",
            user_id=99999,
            vehicle_id=99999,
            pickup_date=date(2026, 12, 15),
            return_date=date(2026, 12, 16),
            pickup_location="Airport",
            return_location="Airport",
            daily_rate_snapshot=Decimal("50.00"),
            total_days=1,
            subtotal=Decimal("50.00"),
            taxes_and_fees=Decimal("5.00"),
            total_amount=Decimal("55.00"),
        )
        db.session.add(orphan_booking)
        with pytest.raises(IntegrityError):
            db.session.commit()
        db.session.rollback()


def test_ai_graceful_fallback(app):
    with app.app_context():
        app.config["GEMINI_API_KEY"] = ""
        status = get_ai_service_status()
        assert status["configured"] is False
        assert status["mode"] == "fallback_mode"

        fallback = graceful_fallback_response("damage_inspection")
        assert fallback["available"] is False
        assert fallback["is_fallback"] is True
        assert "human review" in fallback["message"].lower()


def test_json_error_handlers(client):
    not_found = client.get("/api/nonexistent-endpoint")
    assert not_found.status_code == 404
    nf_payload = not_found.get_json()
    assert nf_payload["success"] is False
    assert nf_payload["error"]["code"] == 404

    method_not_allowed = client.post("/api/health")
    assert method_not_allowed.status_code == 405
    mna_payload = method_not_allowed.get_json()
    assert mna_payload["success"] is False
    assert mna_payload["error"]["code"] == 405


def test_production_config_requires_explicit_secrets():
    with pytest.raises(RuntimeError) as exc_info:
        create_app("production")
    assert "SECRET_KEY" in str(exc_info.value)
    assert "JWT_SECRET_KEY" in str(exc_info.value)
    assert "DATABASE_URL" in str(exc_info.value)
