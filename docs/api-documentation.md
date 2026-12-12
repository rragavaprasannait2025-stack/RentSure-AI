# RentSure AI — REST API Documentation

**Base URL (Local)**: `http://localhost:5000/api`  
**Response Envelope**:

```json
{
  "success": true,
  "message": "...",
  "data": {}
}
```

Errors follow:

```json
{
  "success": false,
  "error": {
    "message": "...",
    "code": 400,
    "details": {}
  }
}
```

---

## Implemented in Module 1 (Foundation)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/` | Public | Service metadata and active module phase |
| `GET` | `/api/health` | Public | Backend health, SQLite connection, registered table list, and safe AI config status |

---

## Implemented in Module 3 (Vehicle Management & Discovery)

- `GET /api/vehicles` *(Public; `include_retired=true` requires Admin JWT)*
- `GET /api/vehicles/<vehicle_id>` *(Public; retired vehicles hidden unless Admin JWT)*
- `GET /api/vehicles/uploads/<filename>` *(Public)*
- `GET /api/vehicles/admin/summary` *(Admin)*
- `POST /api/vehicles` *(Admin)*
- `PUT /api/vehicles/<vehicle_id>` *(Admin)*
- `PATCH /api/vehicles/<vehicle_id>/status` *(Admin)*
- `DELETE /api/vehicles/<vehicle_id>` *(Admin)*
- `POST /api/vehicles/<vehicle_id>/images` *(Admin)*
- `DELETE /api/vehicles/<vehicle_id>/images/<image_id>` *(Admin)*

---

## Implemented in Module 4 (Authentication, Booking & Simulated Payments)

### Authentication (`/api/auth/*`)
- **`POST /api/auth/register`** *(Public)* — Registers a `customer` account (ignores any supplied `role`), hashes password with `scrypt`, returns `user`, `access_token`, `refresh_token` (`201`).
- **`POST /api/auth/login`** *(Public)* — Verifies credentials and returns `user`, `access_token`, `refresh_token` (`200`).
- **`POST /api/auth/logout`** *(Auth)* — Revokes the access token (and optional `refresh_token` in JSON body) in `revoked_tokens`.
- **`GET /api/auth/me`** *(Auth)* — Returns authenticated user profile from DB.
- **`POST /api/auth/refresh`** *(Refresh JWT)* — Issues a fresh `access_token` for active users.
- **`PATCH /api/auth/profile`** *(Auth)* — Updates `full_name` and `phone`.
- **`PATCH /api/auth/change-password`** *(Auth)* — Verifies `current_password` and hashes `new_password` with `scrypt`.

### Rental Pricing Policy (`backend/app/services/pricing_service.py`)
- `total_days = (return_date - pickup_date).days` (`1..90`)
- `subtotal = round_half_up(daily_rate * total_days, 0.01)`
- `taxes_and_fees = round_half_up(subtotal * RENTAL_TAX_RATE, 0.01)` (default `0.10` = 10%)
- `total_amount = round_half_up(subtotal + taxes_and_fees, 0.01)`

### Bookings (`/api/bookings/*`)
Booking statuses: `pending_payment`, `confirmed`, `active`, `completed`, `cancelled`, `payment_failed`.

- **`GET /api/bookings/availability?vehicle_id=&pickup_date=&return_date=`** *(Public)* — Validates dates (`pickup_date >= today`, `return_date > pickup_date`), checks maintenance/retired status and overlapping reservations (`existing.pickup_date < return_date AND existing.return_date > pickup_date`), and returns server-calculated pricing preview.
- **`POST /api/bookings`** *(Customer Auth)* — Acquires write lock/transaction, re-checks overlaps, computes server-side pricing, and creates a `pending_payment` reservation (`201`).
- **`GET /api/bookings`** *(Auth)* — Lists authenticated customer's own bookings (optional `?status=`).
- **`GET /api/bookings/<booking_id>`** *(Owner or Admin)* — Returns booking details (`403` for other customers).
- **`PATCH /api/bookings/<booking_id>/cancel`** *(Owner or Admin)* — Cancels `pending_payment`, `payment_failed`, or `confirmed` bookings; marks completed simulated payments as `refunded`.
- **`GET /api/bookings/admin/all`** *(Admin)* — Paginated list of all customer bookings with `?search=` and `?status=`.
- **`PATCH /api/bookings/admin/<booking_id>/status`** *(Admin)* — Enforces valid state transitions (`confirmed -> active -> completed`, etc.) and syncs vehicle operational status.

### Simulated Payments (`/api/payments/*`)
All payments set `is_simulated=True` and include `"Demo Payment — No Real Money Charged"`. Real card fields (`card_number`, `cvv`, `expiry`, `pin`) are rejected (`400`).

- **`POST /api/payments/simulate`** *(Owner)* — Body: `{ booking_id, outcome: "success" | "failed", payment_method: "simulated_card" | "simulated_wallet" | "simulated_bank", idempotency_key }`. Replays idempotently on matching `idempotency_key` (`200`) and updates `Payment` + `Booking` atomically (`201`).
- **`GET /api/payments/<payment_id>`** *(Owner or Admin)* — Retrieves single simulated payment record.
- **`GET /api/payments/booking/<booking_id>`** *(Owner or Admin)* — Lists payment attempts for a booking.
- **`GET /api/payments/admin/all`** *(Admin)* — Paginated ledger of all simulated payments.

---

## Implemented in Module 5 (AI Vehicle Condition Passport & Damage Review)

### Customer Inspection Endpoints (`@auth_required` + Booking Ownership)

- **`POST /api/inspections`** — Initialize a `pre_rental` or `post_rental` inspection for a `confirmed`/`active`/`completed` booking (`201`). Rejects duplicates (`409`) and requires a submitted `pre_rental` inspection before creating `post_rental`.
- **`GET /api/inspections`** — List inspections for the authenticated user's bookings (optional `?booking_id=` and `?inspection_stage=`).
- **`GET /api/inspections/<inspection_id>`** — Retrieve inspection details, uploaded images, matched `before`/`after` angle pairs, missing angles, and AI observations.
- **`POST /api/inspections/<inspection_id>/images`** (`multipart/form-data`) — Upload/replace `image` for `angle_label` (`front`, `rear`, `left_side`, `right_side`, `front_left`, `front_right`, `dashboard_interior`) while `overall_status == "pending_images"`. Validates extension, MIME, <= 5 MB, and file signature magic bytes.
- **`GET /api/inspections/<inspection_id>/images/<image_id>/file`** — Serves private inspection images only to the booking owner or an administrator (never exposes local OS paths).
- **`DELETE /api/inspections/<inspection_id>/images/<image_id>`** — Deletes an image only while `overall_status == "pending_images"`.
- **`POST /api/inspections/<inspection_id>/submit`** — Validates all 6 required angles are uploaded and locks the inspection (`overall_status = "submitted"`).
- **`POST /api/inspections/<inspection_id>/analyze`** — Runs server-side Gemini Vision comparison on a submitted `post_rental` inspection against the booking's `pre_rental` photos. Gracefully degrades to `fallback_manual_review` without fabricating observations when `GEMINI_API_KEY` is absent or external API calls fail/time out.
- **`GET /api/inspections/<inspection_id>/report`** — Returns the Condition Passport report with phases, matched/missing pairs, observations, admin review summary, and mandatory fairness disclaimer.

### Administrator Inspection Endpoints (`@admin_required`)

- **`GET /api/inspections/admin/all`** — Paginated list with `?status=`, `?stage=`, and `?search=`.
- **`GET /api/inspections/admin/<inspection_id>`** — Full admin inspection detail with customer contact metadata.
- **`PATCH /api/inspections/admin/damage-reports/<report_id>/review`** — Records human administrator decision (`pending_review | verified_by_admin | dismissed_by_admin | requires_further_evidence`) and sanitized `admin_notes`. Never modifies `Payment` or financial charges.
- **`POST /api/inspections/admin/<inspection_id>/notes`** — Appends sanitized timestamped `admin_notes` and optional manual status resolution (`cleared | flagged_for_review | admin_reviewed`).

---

## Implemented in Module 6 (AI Rental Assistant & Smart Recommendations)

### Assistant Chat & Conversation History (`@auth_required` + Rate-Limited)

Rate limit: `ASSISTANT_RATE_LIMIT_MAX` requests per `ASSISTANT_RATE_LIMIT_WINDOW_SECONDS` (default `20` per `60s`, returning `429` when exceeded).

- **`POST /api/assistant/chat`**
  - Body: `{ "message": "string (1-1500 chars)", "conversation_id": "optional existing conv id", "context": { "vehicle_id": 1 } }`
  - Persists user message and assistant reply in `chat_messages` (`ChatMessage`) scoped to `user_id`.
  - Rejects hijacking another user's `conversation_id` (`403`).
  - Protects against prompt injection (`security_guard`) and validates Gemini JSON output against real DB vehicle IDs.
  - Falls back to deterministic DB-grounded answers (`is_fallback: true`) when `GEMINI_API_KEY` is absent or Gemini times out / fails.
- **`GET /api/assistant/conversations`** — Paginated list of authenticated user's conversation threads (`?page=&per_page=`).
- **`GET /api/assistant/conversations/<conversation_id>`** — Paginated messages for an owned conversation (`403` for other users, `404` if missing).
- **`DELETE /api/assistant/conversations/<conversation_id>`** — Deletes all messages in an owned conversation thread.

### Smart Vehicle Recommendations

- **`POST /api/assistant/recommendations`** *(Public + Rate-Limited)*
  - Body: `{ category, min_budget, max_budget, passengers, transmission, fuel_type, electric_only, location, pickup_date, return_date, duration_days, features }`
  - Excludes `maintenance` and `retired` vehicles, checks real date overlaps via `check_vehicle_availability()` when dates are supplied, and computes pricing via `calculate_rental_pricing()`.
  - Computes a deterministic application fit score (`0–100`, non-AI) and returns `recommendations`, closest `alternatives` when exact matches are empty, `match_reasons`, and `mismatch_notes`.

---

## Implemented in Module 7 (Admin Dashboard, Operations & Customer Directory)

All `/api/admin/*` endpoints strictly enforce `@admin_required` (JWT verification + database `User.role == "admin"` and `User.is_active == True` check). Client-supplied role headers are never trusted.

### Admin Dashboard Analytics

- **`GET /api/admin/dashboard`** (`@admin_required`)
  - Query params:
    - `start_date`, `end_date` (optional ISO `YYYY-MM-DD`, validated so `start_date <= end_date`)
    - `activity_page` (default `1`), `activity_per_page` (default `5`, max `20`)
  - Returns aggregated metrics (`customers`, `vehicles`, `bookings`, `payments` explicitly flagged `is_simulated: true` with demo disclaimer, and `inspections` + damage observation review breakdowns), chart datasets (`bookings_over_time`, `booking_status_distribution`, `vehicle_category_distribution`, `payment_status_distribution`, `inspection_review_distribution`), and paginated `recent_bookings` / `recent_inspections`.

### Admin Customer Directory

- **`GET /api/admin/customers`** (`@admin_required`)
  - Query params: `search` (matches `full_name`, `email`, `phone`), `status` (`all | active | inactive`), `sort_by` (`created_at | full_name | booking_count`), `sort_order` (`asc | desc`), `page`, `per_page`.
  - Excludes administrator accounts and never exposes `password_hash`, JWTs, or private credentials.
- **`GET /api/admin/customers/<customer_id>`** (`@admin_required`)
  - Returns safe customer summary (`booking_count`, `inspections_count`, account status) and reservation history (`404` if missing or non-customer).

---

## Remaining Planned Scope (Module 8)
- Production deployment guides (Vercel + Render) and final hackathon showcase verification.
