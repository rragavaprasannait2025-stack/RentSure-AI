"""Backend tests for Module 5 AI Vehicle Condition Passport & Damage Review."""

from datetime import date, timedelta
from decimal import Decimal
import io
import json
import pytest
from flask_jwt_extended import create_access_token

from app import create_app
from app.models import Booking, Payment, User, Vehicle, db

VALID_PNG_BYTES = (
    b"\x89PNG\r\n\x1a\n"
    b"\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
    b"\x00\x00\x00\x0cIDATx\x9cc`\x00\x00\x00\x02\x00\x01\xe2!\xbc3"
    b"\x00\x00\x00\x00IEND\xaeB`\x82"
)
REQUIRED_ANGLES = (
    "front",
    "rear",
    "left_side",
    "right_side",
    "front_left",
    "front_right",
)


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


def _setup_booking(app, client):
    with app.app_context():
        admin = User(
            full_name="Passport Admin",
            email="admin@rentsure.ai",
            password_hash="hashed",
            role="admin",
        )
        owner = User(
            full_name="Booking Owner",
            email="owner@example.com",
            password_hash="hashed",
            role="customer",
        )
        other = User(
            full_name="Other Customer",
            email="other@example.com",
            password_hash="hashed",
            role="customer",
        )
        vehicle = Vehicle(
            make="Toyota",
            model="Corolla Hybrid",
            year=2025,
            license_plate="RS-PASS-1",
            category="sedan",
            daily_rate=Decimal("60.00"),
            location="Downtown Hub",
            status="available",
        )
        db.session.add_all([admin, owner, other, vehicle])
        db.session.flush()

        booking = Booking(
            booking_reference="RS-BK-PASS-1",
            user_id=owner.id,
            vehicle_id=vehicle.id,
            pickup_date=date.today() + timedelta(days=1),
            return_date=date.today() + timedelta(days=4),
            pickup_location="Downtown Hub",
            return_location="Downtown Hub",
            daily_rate_snapshot=Decimal("60.00"),
            total_days=3,
            subtotal=Decimal("180.00"),
            taxes_and_fees=Decimal("18.00"),
            total_amount=Decimal("198.00"),
            status="confirmed",
        )
        db.session.add(booking)
        db.session.flush()

        payment = Payment(
            booking_id=booking.id,
            user_id=owner.id,
            amount=Decimal("198.00"),
            transaction_reference="SIM-TX-PASS-1",
            status="completed",
            is_simulated=True,
        )
        db.session.add(payment)
        db.session.commit()

        return {
            "booking_id": booking.id,
            "payment_id": payment.id,
            "admin_headers": {
                "Authorization": f"Bearer {create_access_token(identity=str(admin.id))}"
            },
            "owner_headers": {
                "Authorization": f"Bearer {create_access_token(identity=str(owner.id))}"
            },
            "other_headers": {
                "Authorization": f"Bearer {create_access_token(identity=str(other.id))}"
            },
        }


def _upload_angle(client, inspection_id, angle, headers, content=VALID_PNG_BYTES, filename="photo.png"):
    return client.post(
        f"/api/inspections/{inspection_id}/images",
        data={
            "angle_label": angle,
            "image": (io.BytesIO(content), filename),
        },
        content_type="multipart/form-data",
        headers=headers,
    )


def test_ownership_and_image_upload_security(app, client):
    ctx = _setup_booking(app, client)
    booking_id = ctx["booking_id"]

    # Unauthenticated / non-owner cannot create inspection
    assert (
        client.post(
            "/api/inspections",
            json={"booking_id": booking_id, "inspection_stage": "pre_rental"},
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/api/inspections",
            json={"booking_id": booking_id, "inspection_stage": "pre_rental"},
            headers=ctx["other_headers"],
        ).status_code
        == 403
    )

    # Owner creates pre_rental inspection
    create_resp = client.post(
        "/api/inspections",
        json={
            "booking_id": booking_id,
            "inspection_stage": "pre_rental",
            "odometer_reading": 12450,
            "fuel_level": "Full",
        },
        headers=ctx["owner_headers"],
    )
    assert create_resp.status_code == 201
    insp_id = create_resp.get_json()["data"]["inspection"]["id"]

    # Duplicate stage rejected
    assert (
        client.post(
            "/api/inspections",
            json={"booking_id": booking_id, "inspection_stage": "pre_rental"},
            headers=ctx["owner_headers"],
        ).status_code
        == 409
    )

    # Invalid file signature & oversized upload rejected
    assert (
        _upload_angle(
            client, insp_id, "front", ctx["owner_headers"], b"fake-png", "bad.png"
        ).status_code
        == 400
    )
    assert (
        _upload_angle(
            client,
            insp_id,
            "front",
            ctx["owner_headers"],
            VALID_PNG_BYTES + (b"0" * (5 * 1024 * 1024 + 10)),
            "huge.png",
        ).status_code
        == 413
    )

    # Valid upload succeeds and hides private filesystem path
    up_resp = _upload_angle(client, insp_id, "front", ctx["owner_headers"])
    assert up_resp.status_code == 201
    img_data = up_resp.get_json()["data"]["image"]
    assert "file_path" not in img_data
    assert img_data["image_url"] == f"/api/inspections/{insp_id}/images/{img_data['id']}/file"

    # Protected image endpoint blocks unauthenticated and other customers
    assert client.get(img_data["image_url"]).status_code == 401
    assert client.get(img_data["image_url"], headers=ctx["other_headers"]).status_code == 403
    owner_img = client.get(img_data["image_url"], headers=ctx["owner_headers"])
    assert owner_img.status_code == 200
    assert owner_img.data == VALID_PNG_BYTES
    owner_img.close()

    # Delete & re-upload while editable
    assert (
        client.delete(
            f"/api/inspections/{insp_id}/images/{img_data['id']}",
            headers=ctx["owner_headers"],
        ).status_code
        == 200
    )


def test_submission_validation_gemini_fallback_and_timeout(app, client, monkeypatch):
    ctx = _setup_booking(app, client)
    booking_id = ctx["booking_id"]

    pre_id = client.post(
        "/api/inspections",
        json={"booking_id": booking_id, "inspection_stage": "pre_rental"},
        headers=ctx["owner_headers"],
    ).get_json()["data"]["inspection"]["id"]

    # Incomplete angles cannot be submitted
    assert _upload_angle(client, pre_id, "front", ctx["owner_headers"]).status_code == 201
    incomplete = client.post(
        f"/api/inspections/{pre_id}/submit", headers=ctx["owner_headers"]
    )
    assert incomplete.status_code == 400
    assert "rear" in incomplete.get_json()["error"]["details"]["missing_required_angles"]

    # Upload remaining required angles + submit
    for ang in REQUIRED_ANGLES[1:]:
        assert _upload_angle(client, pre_id, ang, ctx["owner_headers"]).status_code == 201
    sub_pre = client.post(f"/api/inspections/{pre_id}/submit", headers=ctx["owner_headers"])
    assert sub_pre.status_code == 200
    assert sub_pre.get_json()["data"]["inspection"]["overall_status"] == "submitted"

    # Modifications blocked after submission
    assert _upload_angle(client, pre_id, "front", ctx["owner_headers"]).status_code == 409

    # Post-rental inspection creation & submission
    post_id = client.post(
        "/api/inspections",
        json={"booking_id": booking_id, "inspection_stage": "post_rental"},
        headers=ctx["owner_headers"],
    ).get_json()["data"]["inspection"]["id"]
    for ang in REQUIRED_ANGLES:
        assert _upload_angle(client, post_id, ang, ctx["owner_headers"]).status_code == 201
    assert (
        client.post(
            f"/api/inspections/{post_id}/submit", headers=ctx["owner_headers"]
        ).status_code
        == 200
    )

    # 1) Gemini unconfigured -> graceful fallback with zero fake observations
    fallback_resp = client.post(
        f"/api/inspections/{post_id}/analyze", headers=ctx["owner_headers"]
    )
    assert fallback_resp.status_code == 200
    fb_insp = fallback_resp.get_json()["data"]["inspection"]
    assert fb_insp["ai_service_status"] == "unavailable_fallback"
    assert fb_insp["overall_status"] == "fallback_manual_review"
    assert fb_insp["damage_reports"] == []
    assert fb_insp["paired_comparison"]["matched_count"] == 6

    # 2) Gemini configured but times out -> timeout_fallback with zero fake observations
    app.config["GEMINI_API_KEY"] = "test-server-key"

    def raise_timeout(*_args, **_kwargs):
        raise TimeoutError("Simulated timeout")

    monkeypatch.setattr(
        "app.ai.gemini_service._invoke_gemini_generate_content", raise_timeout
    )
    timeout_resp = client.post(
        f"/api/inspections/{post_id}/analyze", headers=ctx["owner_headers"]
    )
    assert timeout_resp.status_code == 200
    to_insp = timeout_resp.get_json()["data"]["inspection"]
    assert to_insp["ai_service_status"] == "timeout_fallback"
    assert to_insp["overall_status"] == "fallback_manual_review"
    assert to_insp["damage_reports"] == []


def test_mocked_gemini_analysis_admin_review_and_no_financial_mutation(app, client, monkeypatch):
    ctx = _setup_booking(app, client)
    booking_id = ctx["booking_id"]

    pre_id = client.post(
        "/api/inspections",
        json={"booking_id": booking_id, "inspection_stage": "pre_rental"},
        headers=ctx["owner_headers"],
    ).get_json()["data"]["inspection"]["id"]
    for ang in REQUIRED_ANGLES:
        _upload_angle(client, pre_id, ang, ctx["owner_headers"])
    client.post(f"/api/inspections/{pre_id}/submit", headers=ctx["owner_headers"])

    post_id = client.post(
        "/api/inspections",
        json={"booking_id": booking_id, "inspection_stage": "post_rental"},
        headers=ctx["owner_headers"],
    ).get_json()["data"]["inspection"]["id"]
    for ang in REQUIRED_ANGLES:
        _upload_angle(client, post_id, ang, ctx["owner_headers"])
    client.post(f"/api/inspections/{post_id}/submit", headers=ctx["owner_headers"])

    # Mock structured Gemini Vision response
    app.config["GEMINI_API_KEY"] = "test-server-key"
    mocked_ai_json = {
        "overall_assessment": "One surface scuff difference noted on front bumper; requires human review.",
        "comparison_limitations": ["Slight glare on hood reflection."],
        "observations": [
            {
                "observation_id": "obs-front-1",
                "angle": "front",
                "observation_type": "possible_new_damage",
                "severity": "minor",
                "description": "Linear scuff-like mark on lower front bumper.",
                "confidence_level": "medium",
                "evidence_explanation": "Present in after photo; not visible in before photo.",
                "comparison_limitations": "Minor shadow variation.",
                "requires_human_review": True,
            }
        ],
    }

    def fake_gemini(*_args, **_kwargs):
        return {
            "candidates": [
                {"content": {"parts": [{"text": json.dumps(mocked_ai_json)}]}}
            ]
        }

    monkeypatch.setattr(
        "app.ai.gemini_service._invoke_gemini_generate_content", fake_gemini
    )

    analyze_resp = client.post(
        f"/api/inspections/{post_id}/analyze", headers=ctx["owner_headers"]
    )
    assert analyze_resp.status_code == 200
    insp_data = analyze_resp.get_json()["data"]["inspection"]
    assert insp_data["ai_service_status"] == "completed"
    assert insp_data["overall_status"] == "flagged_for_review"
    assert len(insp_data["damage_reports"]) == 1
    obs = insp_data["damage_reports"][0]
    assert obs["review_status"] == "pending_review"
    assert "requires human verification" in obs["ai_observation_label"].lower()
    assert obs["confidence_level"] == "medium"

    # Customer cannot access admin review endpoints
    assert client.get("/api/inspections/admin/all", headers=ctx["owner_headers"]).status_code == 403
    assert (
        client.patch(
            f"/api/inspections/admin/damage-reports/{obs['id']}/review",
            json={"review_status": "verified_by_admin"},
            headers=ctx["owner_headers"],
        ).status_code
        == 403
    )

    # Admin reviews observation & adds sanitized notes
    review_resp = client.patch(
        f"/api/inspections/admin/damage-reports/{obs['id']}/review",
        json={
            "review_status": "verified_by_admin",
            "admin_notes": "<script>alert(1)</script>Confirmed scuff near lower lip.",
        },
        headers=ctx["admin_headers"],
    )
    assert review_resp.status_code == 200
    rev_data = review_resp.get_json()["data"]
    assert rev_data["damage_report"]["review_status"] == "verified_by_admin"
    assert "<script>" not in rev_data["damage_report"]["admin_notes"]
    assert rev_data["damage_report"]["reviewed_by_admin_id"] is not None
    assert rev_data["inspection"]["overall_status"] == "admin_reviewed"

    # Admin inspection note endpoint
    note_resp = client.post(
        f"/api/inspections/admin/{post_id}/notes",
        json={"admin_notes": "<b>Reviewed</b> full gallery."},
        headers=ctx["admin_headers"],
    )
    assert note_resp.status_code == 200
    assert "<b>" not in note_resp.get_json()["data"]["inspection"]["admin_notes"]

    # Report endpoint includes mandatory disclaimer
    rep_resp = client.get(
        f"/api/inspections/{post_id}/report", headers=ctx["owner_headers"]
    )
    assert rep_resp.status_code == 200
    rep_data = rep_resp.get_json()["data"]
    assert "do not independently establish" in rep_data["disclaimer"].lower()
    assert rep_data["review_summary"]["counts"]["verified_by_admin"] == 1

    # Fairness guard: AI & review NEVER altered Payment or Booking total
    with app.app_context():
        booking = db.session.get(Booking, booking_id)
        payment = db.session.get(Payment, ctx["payment_id"])
        assert booking.total_amount == Decimal("198.00")
        assert booking.status == "confirmed"
        assert payment.amount == Decimal("198.00")
        assert payment.status == "completed"
        assert db.session.query(Payment).count() == 1
