"""Backend tests for Module 7 Admin Dashboard Analytics, Customer Directory & Security."""

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
import pytest
from flask_jwt_extended import create_access_token

from app import create_app
from app.models import Booking, DamageReport, Inspection, Payment, User, Vehicle, db


@pytest.fixture()
def app(tmp_path):
    app = create_app("testing")
    app.config["UPLOAD_FOLDER"] = str(tmp_path / "uploads")
    app.config["GEMINI_API_KEY"] = ""
    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()


def _seed_admin_world(app):
    with app.app_context():
        admin = User(
            full_name="Operations Admin",
            email="ops.admin@rentsure.ai",
            password_hash="scrypt:secret-hash",
            role="admin",
            is_active=True,
        )
        alice = User(
            full_name="Alice Traveler",
            email="alice@example.com",
            phone="+1-555-0101",
            password_hash="scrypt:secret-hash-alice",
            role="customer",
            is_active=True,
        )
        bob = User(
            full_name="Bob Commuter",
            email="bob@example.com",
            phone="+1-555-0202",
            password_hash="scrypt:secret-hash-bob",
            role="customer",
            is_active=False,
        )
        db.session.add_all([admin, alice, bob])
        db.session.flush()

        v_avail = Vehicle(
            make="Toyota",
            model="Corolla Hybrid",
            year=2025,
            license_plate="ADM-101",
            category="sedan",
            transmission="automatic",
            fuel_type="hybrid",
            seats=5,
            daily_rate=Decimal("60.00"),
            location="Downtown Hub",
            status="available",
        )
        v_maint = Vehicle(
            make="Mazda",
            model="CX-5",
            year=2024,
            license_plate="ADM-202",
            category="suv",
            transmission="automatic",
            fuel_type="petrol",
            seats=5,
            daily_rate=Decimal("75.00"),
            location="Airport",
            status="maintenance",
        )
        v_rented = Vehicle(
            make="Hyundai",
            model="Ioniq 5",
            year=2025,
            license_plate="ADM-303",
            category="electric",
            transmission="automatic",
            fuel_type="electric",
            seats=5,
            daily_rate=Decimal("90.00"),
            location="Airport",
            status="rented",
        )
        db.session.add_all([v_avail, v_maint, v_rented])
        db.session.flush()

        today = datetime.now(timezone.utc).date()
        dt_recent = datetime.now(timezone.utc)
        dt_older = dt_recent - timedelta(days=10)

        b_confirmed = Booking(
            booking_reference="RS-ADM-0001",
            user_id=alice.id,
            vehicle_id=v_avail.id,
            pickup_date=today + timedelta(days=2),
            return_date=today + timedelta(days=4),
            pickup_location="Downtown Hub",
            return_location="Downtown Hub",
            daily_rate_snapshot=Decimal("60.00"),
            total_days=2,
            subtotal=Decimal("120.00"),
            taxes_and_fees=Decimal("12.00"),
            total_amount=Decimal("132.00"),
            status="confirmed",
            created_at=dt_recent,
            updated_at=dt_recent,
        )
        b_active = Booking(
            booking_reference="RS-ADM-0002",
            user_id=alice.id,
            vehicle_id=v_rented.id,
            pickup_date=today,
            return_date=today + timedelta(days=3),
            pickup_location="Airport",
            return_location="Airport",
            daily_rate_snapshot=Decimal("90.00"),
            total_days=3,
            subtotal=Decimal("270.00"),
            taxes_and_fees=Decimal("27.00"),
            total_amount=Decimal("297.00"),
            status="active",
            created_at=dt_recent,
            updated_at=dt_recent,
        )
        b_cancelled = Booking(
            booking_reference="RS-ADM-0003",
            user_id=bob.id,
            vehicle_id=v_avail.id,
            pickup_date=today + timedelta(days=6),
            return_date=today + timedelta(days=7),
            pickup_location="Downtown Hub",
            return_location="Downtown Hub",
            daily_rate_snapshot=Decimal("60.00"),
            total_days=1,
            subtotal=Decimal("60.00"),
            taxes_and_fees=Decimal("6.00"),
            total_amount=Decimal("66.00"),
            status="cancelled",
            created_at=dt_older,
            updated_at=dt_older,
        )
        db.session.add_all([b_confirmed, b_active, b_cancelled])
        db.session.flush()

        p_ok = Payment(
            booking_id=b_confirmed.id,
            user_id=alice.id,
            amount=Decimal("132.00"),
            currency="USD",
            payment_method="simulated_card",
            transaction_reference="SIM-TX-001",
            status="completed",
            is_simulated=True,
            paid_at=dt_recent,
            created_at=dt_recent,
        )
        p_fail = Payment(
            booking_id=b_active.id,
            user_id=alice.id,
            amount=Decimal("297.00"),
            currency="USD",
            payment_method="simulated_wallet",
            transaction_reference="SIM-TX-002",
            status="failed",
            is_simulated=True,
            created_at=dt_recent,
        )
        p_refund = Payment(
            booking_id=b_cancelled.id,
            user_id=bob.id,
            amount=Decimal("66.00"),
            currency="USD",
            payment_method="simulated_bank",
            transaction_reference="SIM-TX-003",
            status="refunded",
            is_simulated=True,
            paid_at=dt_older,
            created_at=dt_older,
        )
        db.session.add_all([p_ok, p_fail, p_refund])
        db.session.flush()

        insp_pending = Inspection(
            booking_id=b_active.id,
            vehicle_id=v_rented.id,
            inspector_user_id=alice.id,
            inspection_stage="post_rental",
            overall_status="flagged_for_review",
            ai_service_status="completed",
            created_at=dt_recent,
            updated_at=dt_recent,
        )
        insp_cleared = Inspection(
            booking_id=b_confirmed.id,
            vehicle_id=v_avail.id,
            inspector_user_id=alice.id,
            inspection_stage="pre_rental",
            overall_status="cleared",
            ai_service_status="not_run",
            created_at=dt_older,
            updated_at=dt_older,
        )
        db.session.add_all([insp_pending, insp_cleared])
        db.session.flush()

        dr_pending = DamageReport(
            inspection_id=insp_pending.id,
            booking_id=b_active.id,
            vehicle_id=v_rented.id,
            damage_type="scratch",
            vehicle_zone="rear_bumper",
            severity="minor",
            review_status="pending_review",
            ai_description="Potential minor surface scuff mark.",
            created_at=dt_recent,
            updated_at=dt_recent,
        )
        dr_dismissed = DamageReport(
            inspection_id=insp_pending.id,
            booking_id=b_active.id,
            vehicle_id=v_rented.id,
            damage_type="shadow_or_dirt",
            vehicle_zone="left_door",
            severity="unclear",
            review_status="dismissed_by_admin",
            reviewed_by_admin_id=admin.id,
            ai_description="Likely reflection.",
            created_at=dt_recent,
            updated_at=dt_recent,
        )
        db.session.add_all([dr_pending, dr_dismissed])
        db.session.commit()

        return {
            "admin_id": admin.id,
            "alice_id": alice.id,
            "bob_id": bob.id,
            "b_confirmed_id": b_confirmed.id,
            "b_active_id": b_active.id,
            "b_cancelled_id": b_cancelled.id,
            "insp_pending_id": insp_pending.id,
            "dr_pending_id": dr_pending.id,
            "admin_token": create_access_token(identity=str(admin.id)),
            "alice_token": create_access_token(identity=str(alice.id)),
            "recent_day": dt_recent.date().isoformat(),
            "older_day": dt_older.date().isoformat(),
        }


def test_admin_endpoints_enforce_authentication_and_db_role(app, client):
    ctx = _seed_admin_world(app)

    protected_paths = [
        "/api/admin/dashboard",
        "/api/admin/customers",
        f"/api/admin/customers/{ctx['alice_id']}",
        "/api/bookings/admin/all",
        "/api/payments/admin/all",
        "/api/inspections/admin/all",
    ]
    for path in protected_paths:
        unauth = client.get(path)
        assert unauth.status_code == 401

        spoofed = client.get(
            path,
            headers={
                "Authorization": f"Bearer {ctx['alice_token']}",
                "X-User-Role": "admin",
            },
        )
        assert spoofed.status_code == 403


def test_admin_dashboard_metrics_charts_date_filters_and_pagination(app, client):
    ctx = _seed_admin_world(app)
    headers = {"Authorization": f"Bearer {ctx['admin_token']}"}

    # Unfiltered dashboard aggregates entire fixture world
    res = client.get(
        "/api/admin/dashboard?activity_page=1&activity_per_page=2",
        headers=headers,
    )
    assert res.status_code == 200
    data = res.get_json()["data"]

    assert data["metrics"]["customers"] == {"total": 2, "active": 1}
    assert data["metrics"]["vehicles"] == {
        "total": 3,
        "active_available": 1,
        "rented": 1,
        "maintenance": 1,
        "retired": 0,
        "unavailable": 2,
    }
    assert data["metrics"]["bookings"]["total"] == 3
    assert data["metrics"]["bookings"]["confirmed"] == 1
    assert data["metrics"]["bookings"]["active"] == 1
    assert data["metrics"]["bookings"]["cancelled"] == 1

    payments = data["metrics"]["payments"]
    assert payments["is_simulated"] is True
    assert payments["total_transactions"] == 3
    assert payments["completed_count"] == 1
    assert payments["failed_count"] == 1
    assert payments["refunded_count"] == 1
    assert payments["completed_simulated_total"] == pytest.approx(132.0)
    assert payments["refunded_simulated_total"] == pytest.approx(66.0)

    insp = data["metrics"]["inspections"]
    assert insp["total"] == 2
    assert insp["pending_reviews"] == 1
    assert insp["cleared"] == 1
    assert insp["observations_total"] == 2
    assert insp["observations_pending"] == 1
    assert insp["observations_dismissed"] == 1

    # Charts populated from real DB records
    assert len(data["charts"]["bookings_over_time"]) >= 1
    assert len(data["charts"]["vehicle_category_distribution"]) == 3

    # Pagination on recent activity
    assert len(data["recent_bookings"]["items"]) == 2
    assert data["recent_bookings"]["pagination"]["total_items"] == 3
    assert data["recent_bookings"]["pagination"]["has_next"] is True

    page2 = client.get(
        "/api/admin/dashboard?activity_page=2&activity_per_page=2",
        headers=headers,
    ).get_json()["data"]
    assert len(page2["recent_bookings"]["items"]) == 1

    # Date filter isolating recent day only
    recent_only = client.get(
        f"/api/admin/dashboard?start_date={ctx['recent_day']}&end_date={ctx['recent_day']}",
        headers=headers,
    )
    assert recent_only.status_code == 200
    r_data = recent_only.get_json()["data"]
    assert r_data["metrics"]["bookings"]["total"] == 2
    assert r_data["metrics"]["bookings"]["cancelled"] == 0
    assert r_data["metrics"]["payments"]["total_transactions"] == 2

    # Invalid date ranges rejected cleanly
    bad_dates = client.get(
        "/api/admin/dashboard?start_date=2026-12-20&end_date=2026-12-01",
        headers=headers,
    )
    assert bad_dates.status_code == 400


def test_admin_customers_directory_privacy_search_and_detail(app, client):
    ctx = _seed_admin_world(app)
    headers = {"Authorization": f"Bearer {ctx['admin_token']}"}

    res = client.get("/api/admin/customers?page=1&per_page=1", headers=headers)
    assert res.status_code == 200
    payload = res.get_json()["data"]
    assert payload["pagination"]["total_items"] == 2
    assert payload["pagination"]["total_pages"] == 2
    assert len(payload["items"]) == 1

    # Ensure password_hash / tokens are never leaked and admins are excluded
    all_res = client.get("/api/admin/customers?search=alice", headers=headers)
    assert all_res.status_code == 200
    items = all_res.get_json()["data"]["items"]
    assert len(items) == 1
    alice_item = items[0]
    assert alice_item["email"] == "alice@example.com"
    assert alice_item["booking_count"] == 2
    assert "password_hash" not in alice_item
    assert "password" not in alice_item

    # Customer detail includes safe booking history
    detail = client.get(
        f"/api/admin/customers/{ctx['alice_id']}", headers=headers
    )
    assert detail.status_code == 200
    detail_data = detail.get_json()["data"]
    assert detail_data["customer"]["booking_count"] == 2
    assert detail_data["customer"]["inspections_count"] == 2
    assert len(detail_data["bookings"]) == 2
    assert "password_hash" not in detail_data["customer"]

    # Admin account cannot be queried via customer directory endpoint
    admin_lookup = client.get(
        f"/api/admin/customers/{ctx['admin_id']}", headers=headers
    )
    assert admin_lookup.status_code == 404


def test_admin_booking_lifecycle_and_inspection_review_financial_isolation(app, client):
    ctx = _seed_admin_world(app)
    headers = {"Authorization": f"Bearer {ctx['admin_token']}"}

    # Complete active booking -> valid transition -> vehicle returns to available
    complete_res = client.patch(
        f"/api/bookings/admin/{ctx['b_active_id']}/status",
        json={"status": "completed"},
        headers=headers,
    )
    assert complete_res.status_code == 200
    assert complete_res.get_json()["data"]["booking"]["status"] == "completed"

    # Invalid reverse transition from completed -> active is rejected
    bad_transition = client.patch(
        f"/api/bookings/admin/{ctx['b_active_id']}/status",
        json={"status": "active"},
        headers=headers,
    )
    assert bad_transition.status_code == 409

    # Reviewing & verifying an AI observation persists audit history and never mutates payments
    review_res = client.patch(
        f"/api/inspections/admin/damage-reports/{ctx['dr_pending_id']}/review",
        json={
            "review_status": "verified_by_admin",
            "admin_notes": "Confirmed minor rear scuff manually.",
        },
        headers=headers,
    )
    assert review_res.status_code == 200
    assert (
        review_res.get_json()["data"]["damage_report"]["review_status"]
        == "verified_by_admin"
    )

    notes_res = client.post(
        f"/api/inspections/admin/{ctx['insp_pending_id']}/notes",
        json={
            "admin_notes": "Inspection audit finalized by admin.",
            "overall_status": "admin_reviewed",
        },
        headers=headers,
    )
    assert notes_res.status_code == 200
    assert (
        notes_res.get_json()["data"]["inspection"]["overall_status"]
        == "admin_reviewed"
    )

    # Confirm payments ledger and booking total remain completely untouched
    with app.app_context():
        booking = db.session.get(Booking, ctx["b_active_id"])
        assert booking.total_amount == Decimal("297.00")
        payments = Payment.query.filter_by(booking_id=ctx["b_active_id"]).all()
        assert len(payments) == 1
        assert payments[0].amount == Decimal("297.00")
        assert payments[0].status == "failed"
