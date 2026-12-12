"""Backend tests for Module 4 Authentication, Booking, Pricing, and Simulated Payments."""

from datetime import date, timedelta
from decimal import Decimal
import pytest
from flask_jwt_extended import create_access_token

from app import create_app
from app.models import Booking, Payment, User, Vehicle, db
from app.services.pricing_service import calculate_rental_pricing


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


def _future_dates(start_offset: int = 3, days: int = 4) -> tuple[str, str]:
    pickup = date.today() + timedelta(days=start_offset)
    ret = pickup + timedelta(days=days)
    return pickup.isoformat(), ret.isoformat()


def _register_and_get_headers(client, email: str, full_name: str = "Test Customer") -> dict:
    resp = client.post(
        "/api/auth/register",
        json={
            "full_name": full_name,
            "email": email,
            "phone": "+1 555 0100",
            "password": "Password123",
            "role": "admin",  # Must be ignored by backend
        },
    )
    assert resp.status_code == 201
    data = resp.get_json()["data"]
    assert data["user"]["role"] == "customer"
    return {
        "headers": {"Authorization": f"Bearer {data['access_token']}"},
        "refresh_token": data["refresh_token"],
        "user": data["user"],
    }


def _create_admin_headers(app) -> dict:
    with app.app_context():
        admin = User(
            full_name="Fleet Admin",
            email="admin@rentsure.ai",
            password_hash="hashed-admin",
            role="admin",
        )
        db.session.add(admin)
        db.session.commit()
        token = create_access_token(identity=str(admin.id))
        return {"Authorization": f"Bearer {token}"}


def _seed_vehicle(app, *, daily_rate=Decimal("60.00"), status="available", plate="RS-401") -> int:
    with app.app_context():
        vehicle = Vehicle(
            make="Toyota",
            model="Camry",
            year=2025,
            license_plate=plate,
            category="sedan",
            transmission="automatic",
            fuel_type="hybrid",
            seats=5,
            daily_rate=daily_rate,
            location="Downtown Hub",
            status=status,
        )
        db.session.add(vehicle)
        db.session.commit()
        return vehicle.id


def test_auth_register_login_profile_password_refresh_and_logout(app, client):
    # Weak password rejected
    weak = client.post(
        "/api/auth/register",
        json={"full_name": "Ab", "email": "weak@example.com", "password": "onlyletters"},
    )
    assert weak.status_code == 400

    # Valid customer registration (role escalation attempt ignored)
    reg = _register_and_get_headers(client, "amina@example.com", "Amina Patel")
    headers = reg["headers"]

    # Duplicate email rejected
    dup = client.post(
        "/api/auth/register",
        json={"full_name": "Dup", "email": "AMINA@example.com", "password": "Password123"},
    )
    assert dup.status_code == 409

    # Password is hashed with scrypt, never stored in plaintext
    with app.app_context():
        user_row = User.query.filter_by(email="amina@example.com").first()
        assert user_row.password_hash != "Password123"
        assert user_row.password_hash.startswith("scrypt:")

    # /auth/me
    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.get_json()["data"]["user"]["email"] == "amina@example.com"
    assert "password_hash" not in me.get_json()["data"]["user"]

    # Update profile
    prof = client.patch(
        "/api/auth/profile",
        json={"full_name": "Amina K. Patel", "phone": "+1 555 9999", "role": "admin"},
        headers=headers,
    )
    assert prof.status_code == 200
    assert prof.get_json()["data"]["user"]["full_name"] == "Amina K. Patel"
    assert prof.get_json()["data"]["user"]["role"] == "customer"

    # Change password
    bad_pw = client.patch(
        "/api/auth/change-password",
        json={"current_password": "WrongPassword1", "new_password": "NewPassword123"},
        headers=headers,
    )
    assert bad_pw.status_code == 400

    ok_pw = client.patch(
        "/api/auth/change-password",
        json={"current_password": "Password123", "new_password": "NewPassword123"},
        headers=headers,
    )
    assert ok_pw.status_code == 200

    # Login with new password
    login_resp = client.post(
        "/api/auth/login",
        json={"email": "amina@example.com", "password": "NewPassword123"},
    )
    assert login_resp.status_code == 200
    new_access = login_resp.get_json()["data"]["access_token"]
    new_refresh = login_resp.get_json()["data"]["refresh_token"]

    # Refresh token
    refresh_resp = client.post(
        "/api/auth/refresh",
        headers={"Authorization": f"Bearer {new_refresh}"},
    )
    assert refresh_resp.status_code == 200
    assert "access_token" in refresh_resp.get_json()["data"]

    # Logout revokes token
    logout_resp = client.post(
        "/api/auth/logout",
        json={"refresh_token": new_refresh},
        headers={"Authorization": f"Bearer {new_access}"},
    )
    assert logout_resp.status_code == 200

    revoked_me = client.get(
        "/api/auth/me", headers={"Authorization": f"Bearer {new_access}"}
    )
    assert revoked_me.status_code == 401


def test_missing_invalid_and_expired_jwt(app, client):
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/bookings").status_code == 401
    assert (
        client.get("/api/auth/me", headers={"Authorization": "Bearer invalid.token.here"}).status_code
        == 401
    )

    with app.app_context():
        user = User(
            full_name="Expired User",
            email="expired@example.com",
            password_hash="hash",
            role="customer",
        )
        db.session.add(user)
        db.session.commit()
        expired_token = create_access_token(
            identity=str(user.id), expires_delta=timedelta(seconds=-10)
        )
    expired_resp = client.get(
        "/api/auth/me", headers={"Authorization": f"Bearer {expired_token}"}
    )
    assert expired_resp.status_code == 401


def test_pricing_engine_and_server_side_tamper_resistance(app, client):
    with app.app_context():
        calc = calculate_rental_pricing(Decimal("58.33"), 3)
        assert calc["subtotal"] == Decimal("174.99")
        assert calc["taxes_and_fees"] == Decimal("17.50")
        assert calc["total_amount"] == Decimal("192.49")

    vehicle_id = _seed_vehicle(app, daily_rate=Decimal("60.00"))
    cust = _register_and_get_headers(client, "payer@example.com")
    pickup, ret = _future_dates(2, 3)

    # Attempt to tamper price & user_id & status in request body
    booking_resp = client.post(
        "/api/bookings",
        json={
            "vehicle_id": vehicle_id,
            "pickup_date": pickup,
            "return_date": ret,
            "daily_rate_snapshot": 1.0,
            "total_amount": 1.0,
            "status": "confirmed",
            "user_id": 999,
        },
        headers=cust["headers"],
    )
    assert booking_resp.status_code == 201
    booking = booking_resp.get_json()["data"]["booking"]
    assert booking["daily_rate_snapshot"] == 60.0
    assert booking["total_days"] == 3
    assert booking["subtotal"] == 180.0
    assert booking["taxes_and_fees"] == 18.0
    assert booking["total_amount"] == 198.0
    assert booking["status"] == "pending_payment"
    assert booking["user_id"] == cust["user"]["id"]


def test_availability_overlap_date_validation_and_maintenance_block(app, client):
    avail_vehicle_id = _seed_vehicle(app, plate="RS-AVAIL")
    maint_vehicle_id = _seed_vehicle(app, status="maintenance", plate="RS-MAINT")
    cust1 = _register_and_get_headers(client, "c1@example.com")
    cust2 = _register_and_get_headers(client, "c2@example.com")

    # Past date rejected
    past = (date.today() - timedelta(days=1)).isoformat()
    future = (date.today() + timedelta(days=2)).isoformat()
    assert (
        client.post(
            "/api/bookings",
            json={"vehicle_id": avail_vehicle_id, "pickup_date": past, "return_date": future},
            headers=cust1["headers"],
        ).status_code
        == 400
    )

    # Return <= pickup rejected
    p1, _ = _future_dates(5, 2)
    assert (
        client.post(
            "/api/bookings",
            json={"vehicle_id": avail_vehicle_id, "pickup_date": p1, "return_date": p1},
            headers=cust1["headers"],
        ).status_code
        == 400
    )

    # Maintenance vehicle blocked
    p_ok, r_ok = _future_dates(4, 3)
    assert (
        client.post(
            "/api/bookings",
            json={"vehicle_id": maint_vehicle_id, "pickup_date": p_ok, "return_date": r_ok},
            headers=cust1["headers"],
        ).status_code
        == 409
    )

    # First booking succeeds
    b1 = client.post(
        "/api/bookings",
        json={"vehicle_id": avail_vehicle_id, "pickup_date": p_ok, "return_date": r_ok},
        headers=cust1["headers"],
    )
    assert b1.status_code == 201

    # Overlapping booking by second customer fails with 409
    p_overlap, r_overlap = _future_dates(5, 3)
    avail_check = client.get(
        f"/api/bookings/availability?vehicle_id={avail_vehicle_id}&pickup_date={p_overlap}&return_date={r_overlap}"
    )
    assert avail_check.status_code == 200
    assert avail_check.get_json()["data"]["available"] is False

    b2 = client.post(
        "/api/bookings",
        json={"vehicle_id": avail_vehicle_id, "pickup_date": p_overlap, "return_date": r_overlap},
        headers=cust2["headers"],
    )
    assert b2.status_code == 409

    # Back-to-back non-overlapping booking (starts on return date) succeeds
    p_next, r_next = _future_dates(7, 2)
    b3 = client.post(
        "/api/bookings",
        json={"vehicle_id": avail_vehicle_id, "pickup_date": p_next, "return_date": r_next},
        headers=cust2["headers"],
    )
    assert b3.status_code == 201


def test_simulated_payment_idempotency_failure_retry_and_ownership(app, client):
    vehicle_id = _seed_vehicle(app, daily_rate=Decimal("50.00"), plate="RS-PAY1")
    cust1 = _register_and_get_headers(client, "owner@example.com")
    cust2 = _register_and_get_headers(client, "other@example.com")
    pickup, ret = _future_dates(3, 2)

    b_resp = client.post(
        "/api/bookings",
        json={"vehicle_id": vehicle_id, "pickup_date": pickup, "return_date": ret},
        headers=cust1["headers"],
    )
    booking_id = b_resp.get_json()["data"]["booking"]["id"]

    # Reject real card credentials
    card_resp = client.post(
        "/api/payments/simulate",
        json={"booking_id": booking_id, "outcome": "success", "card_number": "4111"},
        headers=cust1["headers"],
    )
    assert card_resp.status_code == 400

    # Other customer cannot pay or view booking/payment
    assert (
        client.post(
            "/api/payments/simulate",
            json={"booking_id": booking_id, "outcome": "success"},
            headers=cust2["headers"],
        ).status_code
        == 403
    )
    assert client.get(f"/api/bookings/{booking_id}", headers=cust2["headers"]).status_code == 403

    # Simulated failure
    fail_resp = client.post(
        "/api/payments/simulate",
        json={
            "booking_id": booking_id,
            "outcome": "failed",
            "payment_method": "simulated_card",
            "idempotency_key": "idem-fail-1",
        },
        headers=cust1["headers"],
    )
    assert fail_resp.status_code == 201
    fail_data = fail_resp.get_json()["data"]
    assert fail_data["payment"]["status"] == "failed"
    assert fail_data["payment"]["is_simulated"] is True
    assert fail_data["booking"]["status"] == "payment_failed"

    # Retry with success
    ok_resp = client.post(
        "/api/payments/simulate",
        json={
            "booking_id": booking_id,
            "outcome": "success",
            "payment_method": "simulated_wallet",
            "idempotency_key": "idem-ok-1",
        },
        headers=cust1["headers"],
    )
    assert ok_resp.status_code == 201
    ok_data = ok_resp.get_json()["data"]
    assert ok_data["payment"]["status"] == "completed"
    assert ok_data["payment"]["amount"] == 110.0  # 2 * 50 + 10%
    assert ok_data["booking"]["status"] == "confirmed"

    # Idempotent replay returns 200 without duplicate payment row
    replay_resp = client.post(
        "/api/payments/simulate",
        json={
            "booking_id": booking_id,
            "outcome": "success",
            "idempotency_key": "idem-ok-1",
        },
        headers=cust1["headers"],
    )
    assert replay_resp.status_code == 200
    assert replay_resp.get_json()["data"]["idempotent_replay"] is True

    # New payment attempt on already confirmed booking rejected
    dup_charge = client.post(
        "/api/payments/simulate",
        json={
            "booking_id": booking_id,
            "outcome": "success",
            "idempotency_key": "idem-ok-2",
        },
        headers=cust1["headers"],
    )
    assert dup_charge.status_code == 409

    # Customer can read own payment, other customer gets 403
    pay_id = ok_data["payment"]["id"]
    assert client.get(f"/api/payments/{pay_id}", headers=cust1["headers"]).status_code == 200
    assert client.get(f"/api/payments/{pay_id}", headers=cust2["headers"]).status_code == 403


def test_booking_cancellation_and_admin_lifecycle(app, client):
    vehicle_id = _seed_vehicle(app, daily_rate=Decimal("70.00"), plate="RS-ADM1")
    cust = _register_and_get_headers(client, "lifecycle@example.com")
    admin_headers = _create_admin_headers(app)

    # Customer cannot access admin booking/payment endpoints
    assert client.get("/api/bookings/admin/all", headers=cust["headers"]).status_code == 403
    assert client.get("/api/payments/admin/all", headers=cust["headers"]).status_code == 403

    # Booking 1: pay then cancel -> simulated payment becomes refunded
    p1, r1 = _future_dates(2, 2)
    b1_id = client.post(
        "/api/bookings",
        json={"vehicle_id": vehicle_id, "pickup_date": p1, "return_date": r1},
        headers=cust["headers"],
    ).get_json()["data"]["booking"]["id"]

    client.post(
        "/api/payments/simulate",
        json={"booking_id": b1_id, "outcome": "success", "idempotency_key": "idem-c1"},
        headers=cust["headers"],
    )
    cancel_resp = client.patch(f"/api/bookings/{b1_id}/cancel", headers=cust["headers"])
    assert cancel_resp.status_code == 200
    cancelled = cancel_resp.get_json()["data"]["booking"]
    assert cancelled["status"] == "cancelled"
    assert cancelled["latest_payment"]["status"] == "refunded"

    # Booking 2: admin transitions confirmed -> active -> completed
    p2, r2 = _future_dates(6, 2)
    b2_id = client.post(
        "/api/bookings",
        json={"vehicle_id": vehicle_id, "pickup_date": p2, "return_date": r2},
        headers=cust["headers"],
    ).get_json()["data"]["booking"]["id"]
    client.post(
        "/api/payments/simulate",
        json={"booking_id": b2_id, "outcome": "success", "idempotency_key": "idem-c2"},
        headers=cust["headers"],
    )

    to_active = client.patch(
        f"/api/bookings/admin/{b2_id}/status",
        json={"status": "active"},
        headers=admin_headers,
    )
    assert to_active.status_code == 200
    assert to_active.get_json()["data"]["booking"]["status"] == "active"

    # Active booking cannot be cancelled by customer
    assert client.patch(f"/api/bookings/{b2_id}/cancel", headers=cust["headers"]).status_code == 409

    to_completed = client.patch(
        f"/api/bookings/admin/{b2_id}/status",
        json={"status": "completed"},
        headers=admin_headers,
    )
    assert to_completed.status_code == 200
    assert to_completed.get_json()["data"]["booking"]["status"] == "completed"

    # Invalid transition from completed -> cancelled rejected
    bad_transition = client.patch(
        f"/api/bookings/admin/{b2_id}/status",
        json={"status": "cancelled"},
        headers=admin_headers,
    )
    assert bad_transition.status_code == 409

    # Admin lists return both bookings and payments
    assert client.get("/api/bookings/admin/all", headers=admin_headers).get_json()["data"]["pagination"]["total_items"] == 2
    assert client.get("/api/payments/admin/all", headers=admin_headers).get_json()["data"]["pagination"]["total_items"] == 2
