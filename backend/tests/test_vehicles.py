"""Backend tests for Module 3 Vehicle Management & Discovery APIs."""

from datetime import date
from decimal import Decimal
import io
import pytest
from flask_jwt_extended import create_access_token

from app import create_app
from app.models import Booking, User, Vehicle, db

# Minimal valid 1x1 PNG header + bytes
VALID_PNG_BYTES = (
    b"\x89PNG\r\n\x1a\n"
    b"\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
    b"\x00\x00\x00\x0cIDATx\x9cc`\x00\x00\x00\x02\x00\x01\xe2!\xbc3"
    b"\x00\x00\x00\x00IEND\xaeB`\x82"
)


@pytest.fixture()
def app(tmp_path):
    app = create_app("testing")
    app.config["UPLOAD_FOLDER"] = str(tmp_path / "uploads")
    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()


@pytest.fixture()
def auth_headers(app):
    with app.app_context():
        admin = User(
            full_name="Fleet Admin",
            email="admin@rentsure.ai",
            password_hash="hashed-admin",
            role="admin",
        )
        customer = User(
            full_name="Customer One",
            email="customer@example.com",
            password_hash="hashed-customer",
            role="customer",
        )
        db.session.add_all([admin, customer])
        db.session.commit()

        admin_token = create_access_token(identity=str(admin.id))
        customer_token = create_access_token(identity=str(customer.id))
        return {
            "admin": {"Authorization": f"Bearer {admin_token}"},
            "customer": {"Authorization": f"Bearer {customer_token}"},
            "admin_id": admin.id,
            "customer_id": customer.id,
        }


def _sample_vehicle_payload(**overrides):
    base = {
        "make": "Toyota",
        "model": "Corolla Hybrid",
        "year": 2025,
        "license_plate": "RS-1001",
        "vin": "JTDBR32E050100001",
        "category": "sedan",
        "transmission": "automatic",
        "fuel_type": "hybrid",
        "seats": 5,
        "daily_rate": 58.0,
        "mileage": 12000,
        "location": "Downtown Hub",
        "status": "available",
        "description": "Reliable hybrid sedan.",
        "features": ["Apple CarPlay", "Backup Camera"],
    }
    base.update(overrides)
    return base


def test_unauthorized_admin_operations_blocked(client, auth_headers):
    payload = _sample_vehicle_payload()

    # Unauthenticated POST/PUT/PATCH/DELETE must fail with 401
    assert client.post("/api/vehicles", json=payload).status_code == 401
    assert client.get("/api/vehicles/admin/summary").status_code == 401
    assert client.patch("/api/vehicles/1/status", json={"status": "rented"}).status_code == 401
    assert client.delete("/api/vehicles/1").status_code == 401

    # Customer JWT (even with spoofed client role header) must fail with 403
    spoofed_headers = {**auth_headers["customer"], "X-Role": "admin"}
    resp = client.post("/api/vehicles", json=payload, headers=spoofed_headers)
    assert resp.status_code == 403
    assert resp.get_json()["success"] is False

    resp_summary = client.get("/api/vehicles/admin/summary", headers=spoofed_headers)
    assert resp_summary.status_code == 403


def test_create_update_status_and_detail_vehicle(client, auth_headers):
    headers = auth_headers["admin"]

    # Create
    create_resp = client.post("/api/vehicles", json=_sample_vehicle_payload(), headers=headers)
    assert create_resp.status_code == 201
    created = create_resp.get_json()["data"]["vehicle"]
    vehicle_id = created["id"]
    assert created["license_plate"] == "RS-1001"
    assert created["daily_rate"] == 58.0
    assert created["features"] == ["Apple CarPlay", "Backup Camera"]

    # Duplicate plate conflict -> 409
    dup_resp = client.post("/api/vehicles", json=_sample_vehicle_payload(), headers=headers)
    assert dup_resp.status_code == 409

    # Public detail endpoint
    detail_resp = client.get(f"/api/vehicles/{vehicle_id}")
    assert detail_resp.status_code == 200
    assert detail_resp.get_json()["data"]["vehicle"]["make"] == "Toyota"

    # Update
    update_resp = client.put(
        f"/api/vehicles/{vehicle_id}",
        json=_sample_vehicle_payload(daily_rate=64.5, location="Airport Terminal"),
        headers=headers,
    )
    assert update_resp.status_code == 200
    updated = update_resp.get_json()["data"]["vehicle"]
    assert updated["daily_rate"] == 64.5
    assert updated["location"] == "Airport Terminal"

    # Patch status
    status_resp = client.patch(
        f"/api/vehicles/{vehicle_id}/status",
        json={"status": "maintenance"},
        headers=headers,
    )
    assert status_resp.status_code == 200
    assert status_resp.get_json()["data"]["vehicle"]["status"] == "maintenance"

    # Invalid status -> 400
    bad_status = client.patch(
        f"/api/vehicles/{vehicle_id}/status",
        json={"status": "exploded"},
        headers=headers,
    )
    assert bad_status.status_code == 400


def test_search_filtering_sorting_and_pagination(client, auth_headers):
    headers = auth_headers["admin"]
    vehicles_to_create = [
        _sample_vehicle_payload(
            make="Volkswagen",
            model="Golf",
            license_plate="RS-1",
            vin="VIN1",
            category="hatchback",
            transmission="manual",
            fuel_type="petrol",
            seats=5,
            daily_rate=45.0,
            location="Downtown Hub",
        ),
        _sample_vehicle_payload(
            make="Hyundai",
            model="Ioniq 5",
            license_plate="RS-2",
            vin="VIN2",
            category="electric",
            transmission="automatic",
            fuel_type="electric",
            seats=5,
            daily_rate=85.0,
            location="Airport Terminal",
        ),
        _sample_vehicle_payload(
            make="Kia",
            model="Carnival",
            license_plate="RS-3",
            vin="VIN3",
            category="van",
            transmission="automatic",
            fuel_type="petrol",
            seats=7,
            daily_rate=95.0,
            location="Central Station",
        ),
        _sample_vehicle_payload(
            make="Old",
            model="Retired Sedan",
            license_plate="RS-4",
            vin="VIN4",
            category="sedan",
            status="retired",
            daily_rate=30.0,
        ),
    ]
    for item in vehicles_to_create:
        assert client.post("/api/vehicles", json=item, headers=headers).status_code == 201

    # Public list excludes retired by default
    all_resp = client.get("/api/vehicles?sort_by=daily_rate&sort_order=asc")
    assert all_resp.status_code == 200
    all_data = all_resp.get_json()["data"]
    assert all_data["pagination"]["total_items"] == 3
    assert [v["daily_rate"] for v in all_data["items"]] == [45.0, 85.0, 95.0]

    # Search + category + min_seats + max_price
    search_resp = client.get("/api/vehicles?search=ioniq&category=electric&max_price=90")
    assert search_resp.status_code == 200
    assert search_resp.get_json()["data"]["pagination"]["total_items"] == 1

    seats_resp = client.get("/api/vehicles?min_seats=7")
    assert seats_resp.status_code == 200
    assert seats_resp.get_json()["data"]["items"][0]["model"] == "Carnival"

    # Pagination
    page1 = client.get("/api/vehicles?per_page=2&page=1&sort_by=daily_rate&sort_order=asc")
    p1_data = page1.get_json()["data"]
    assert len(p1_data["items"]) == 2
    assert p1_data["pagination"]["total_pages"] == 2
    assert p1_data["pagination"]["has_next"] is True

    page2 = client.get("/api/vehicles?per_page=2&page=2&sort_by=daily_rate&sort_order=asc")
    p2_data = page2.get_json()["data"]
    assert len(p2_data["items"]) == 1
    assert p2_data["pagination"]["has_prev"] is True

    # Admin summary
    summary = client.get("/api/vehicles/admin/summary", headers=headers).get_json()["data"]
    assert summary["total"] == 4
    assert summary["available"] == 3
    assert summary["retired"] == 1


def test_image_upload_validation_and_serving(client, auth_headers):
    headers = auth_headers["admin"]
    create_resp = client.post("/api/vehicles", json=_sample_vehicle_payload(), headers=headers)
    vehicle_id = create_resp.get_json()["data"]["vehicle"]["id"]

    # Spoofed text file pretending to be PNG must be rejected
    bad_upload = client.post(
        f"/api/vehicles/{vehicle_id}/images",
        data={"image": (io.BytesIO(b"not really a png"), "fake.png")},
        content_type="multipart/form-data",
        headers=headers,
    )
    assert bad_upload.status_code == 400

    # Disallowed extension must be rejected
    bad_ext = client.post(
        f"/api/vehicles/{vehicle_id}/images",
        data={"image": (io.BytesIO(b"<html></html>"), "evil.html")},
        content_type="multipart/form-data",
        headers=headers,
    )
    assert bad_ext.status_code == 400

    # Valid PNG upload
    good_upload = client.post(
        f"/api/vehicles/{vehicle_id}/images",
        data={
            "image": (io.BytesIO(VALID_PNG_BYTES), "corolla.png"),
            "is_primary": "true",
        },
        content_type="multipart/form-data",
        headers=headers,
    )
    assert good_upload.status_code == 201
    uploaded_img = good_upload.get_json()["data"]["image"]
    assert uploaded_img["is_primary"] is True
    assert uploaded_img["image_url"].startswith("/api/vehicles/uploads/")

    # Serve uploaded file
    serve_resp = client.get(uploaded_img["image_url"])
    assert serve_resp.status_code == 200
    assert serve_resp.data == VALID_PNG_BYTES
    serve_resp.close()

    # Path traversal rejected
    traversal_resp = client.get("/api/vehicles/uploads/../../run.py")
    assert traversal_resp.status_code in {400, 404}

    # Delete image
    del_resp = client.delete(
        f"/api/vehicles/{vehicle_id}/images/{uploaded_img['id']}",
        headers=headers,
    )
    assert del_resp.status_code == 200
    assert client.get(uploaded_img["image_url"]).status_code == 404


def test_missing_vehicle_and_safe_delete_or_retire(app, client, auth_headers):
    headers = auth_headers["admin"]

    assert client.get("/api/vehicles/99999").status_code == 404
    assert client.put("/api/vehicles/99999", json=_sample_vehicle_payload(), headers=headers).status_code == 404
    assert client.delete("/api/vehicles/99999", headers=headers).status_code == 404

    # Unused vehicle gets deleted permanently
    v1_resp = client.post("/api/vehicles", json=_sample_vehicle_payload(license_plate="DEL-1", vin="VINDEL1"), headers=headers)
    v1_id = v1_resp.get_json()["data"]["vehicle"]["id"]
    del_v1 = client.delete(f"/api/vehicles/{v1_id}", headers=headers)
    assert del_v1.status_code == 200
    assert del_v1.get_json()["data"]["action"] == "deleted"
    assert client.get(f"/api/vehicles/{v1_id}").status_code == 404

    # Vehicle with booking history gets safely retired
    v2_resp = client.post("/api/vehicles", json=_sample_vehicle_payload(license_plate="RET-2", vin="VINRET2"), headers=headers)
    v2_id = v2_resp.get_json()["data"]["vehicle"]["id"]
    with app.app_context():
        booking = Booking(
            booking_reference="RS-HIST-1",
            user_id=auth_headers["customer_id"],
            vehicle_id=v2_id,
            pickup_date=date(2026, 12, 15),
            return_date=date(2026, 12, 17),
            pickup_location="Downtown Hub",
            return_location="Downtown Hub",
            daily_rate_snapshot=Decimal("58.00"),
            total_days=2,
            subtotal=Decimal("116.00"),
            taxes_and_fees=Decimal("11.60"),
            total_amount=Decimal("127.60"),
        )
        db.session.add(booking)
        db.session.commit()

    del_v2 = client.delete(f"/api/vehicles/{v2_id}", headers=headers)
    assert del_v2.status_code == 200
    assert del_v2.get_json()["data"]["action"] == "retired"
    assert del_v2.get_json()["data"]["vehicle"]["status"] == "retired"
    # Public detail hides retired vehicle
    assert client.get(f"/api/vehicles/{v2_id}").status_code == 404
