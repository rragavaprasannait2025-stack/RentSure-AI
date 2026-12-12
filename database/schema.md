# RentSure AI — Database Schema & Relationships

**ORM**: SQLAlchemy (`Flask-SQLAlchemy`)  
**Initial Database**: SQLite (`rentsure_dev.db`) with `PRAGMA foreign_keys=ON` enforced per connection.  
**Portability**: All models use standard SQLAlchemy types (`Integer`, `String`, `Text`, `Numeric(10, 2)`, `Boolean`, `Date`, `DateTime(timezone=True)`, `JSON`) to support migration to PostgreSQL or MySQL via `DATABASE_URL`.

---

## Entity-Relationship Overview

```mermaid
erDiagram
    users ||--o{ bookings : places
    vehicles ||--o{ vehicle_images : has
    vehicles ||--o{ bookings : reserved_in
    bookings ||--o{ payments : paid_by
    bookings ||--o{ inspections : documented_by
    vehicles ||--o{ inspections : inspected_in
    inspections ||--o{ inspection_images : contains
    inspections ||--o{ damage_reports : produces
    bookings ||--o{ damage_reports : linked_to
    vehicles ||--o{ damage_reports : affects
    users ||--o{ damage_reports : reviews
    users ||--o{ chat_messages : sends
    users ||--o{ notifications : receives
```

---

## Tables

### 1. `users` (`User`)
- `id` (PK, Integer)
- `full_name` (String(120), not null)
- `email` (String(255), unique, indexed, not null)
- `password_hash` (String(255), not null)
- `phone` (String(32), nullable)
- `role` (String(32), default `'customer'`) — `customer | admin`
- `is_active` (Boolean, default `True`)
- `created_at`, `updated_at` (DateTime UTC)

### 2. `vehicles` (`Vehicle`)
- `id` (PK, Integer)
- `make` (String(80), not null)
- `model` (String(80), not null)
- `year` (Integer, not null)
- `license_plate` (String(32), unique, not null)
- `vin` (String(64), unique, nullable)
- `category` (String(40), indexed, not null)
- `transmission` (String(32), default `'automatic'`)
- `fuel_type` (String(32), default `'petrol'`)
- `seats` (Integer, default `5`)
- `daily_rate` (Numeric(10, 2), not null)
- `mileage` (Integer, default `0`)
- `location` (String(120), indexed, not null)
- `status` (String(32), default `'available'`, indexed)
- `description` (Text, nullable)
- `features_json` (JSON, nullable)
- `created_at`, `updated_at` (DateTime UTC)

### 3. `vehicle_images` (`VehicleImage`)
- `id` (PK, Integer)
- `vehicle_id` (FK -> `vehicles.id` ON DELETE CASCADE, indexed)
- `image_url` (String(512), not null)
- `is_primary` (Boolean, default `False`)
- `display_order` (Integer, default `0`)
- `created_at` (DateTime UTC)

### 4. `bookings` (`Booking`)
- `id` (PK, Integer)
- `booking_reference` (String(32), unique, indexed, not null)
- `user_id` (FK -> `users.id` ON DELETE RESTRICT, indexed)
- `vehicle_id` (FK -> `vehicles.id` ON DELETE RESTRICT, indexed)
- `pickup_date`, `return_date` (Date, indexed, not null)
- `pickup_location`, `return_location` (String(120), not null)
- `daily_rate_snapshot` (Numeric(10, 2), not null)
- `total_days` (Integer, not null)
- `subtotal` (Numeric(10, 2), not null)
- `taxes_and_fees` (Numeric(10, 2), default `0.00`)
- `total_amount` (Numeric(10, 2), not null)
- `status` (String(32), default `'pending'`, indexed)
- `notes` (Text, nullable)
- `created_at`, `updated_at` (DateTime UTC)

### 5. `payments` (`Payment`) *(Simulated for Hackathon Prototype)*
- `id` (PK, Integer)
- `booking_id` (FK -> `bookings.id` ON DELETE CASCADE, indexed)
- `user_id` (FK -> `users.id` ON DELETE RESTRICT, indexed)
- `amount` (Numeric(10, 2), not null)
- `currency` (String(8), default `'USD'`)
- `payment_method` (String(40), default `'simulated_card'`)
- `transaction_reference` (String(64), unique, not null)
- `idempotency_key` (String(64), unique, indexed, nullable) — prevents duplicate simulated payment charges
- `status` (String(32), default `'pending'`) — `pending | completed | failed | refunded`
- `is_simulated` (Boolean, default `True`)
- `paid_at` (DateTime UTC, nullable)
- `created_at` (DateTime UTC)

### 6. `inspections` (`Inspection`)
- `id` (PK, Integer)
- `booking_id` (FK -> `bookings.id` ON DELETE CASCADE, indexed)
- `vehicle_id` (FK -> `vehicles.id` ON DELETE RESTRICT, indexed)
- `inspector_user_id` (FK -> `users.id` ON DELETE SET NULL, nullable)
- `inspection_stage` (String(32), not null; unique with `booking_id` via `uq_inspections_booking_stage`) — `pre_rental | post_rental`
- `odometer_reading` (Integer, nullable)
- `fuel_level` (String(32), nullable)
- `overall_status` (String(40), default `'pending_images'`, indexed) — `pending_images | submitted | analyzing | flagged_for_review | fallback_manual_review | cleared | admin_reviewed`
- `ai_summary` (Text, nullable)
- `ai_service_status` (String(40), default `'not_run'`) — `not_run | completed | unavailable_fallback | timeout_fallback | quota_fallback | error_fallback | insufficient_images`
- `ai_metadata_json` (JSON, nullable) — matched/missing angles, comparison limitations, analysis timestamp
- `notes` (Text, nullable)
- `admin_notes` (Text, nullable) — timestamped administrator review notes
- `inspected_at` (DateTime UTC, nullable)
- `created_at`, `updated_at` (DateTime UTC)

### 7. `inspection_images` (`InspectionImage`)
- `id` (PK, Integer)
- `inspection_id` (FK -> `inspections.id` ON DELETE CASCADE, indexed)
- `image_stage` (String(16), indexed, not null) — `before | after`
- `angle_label` (String(32), default `'other'`)
- `file_path` (String(512), not null)
- `mime_type` (String(64), nullable)
- `file_size_bytes` (Integer, nullable)
- `uploaded_by_user_id` (FK -> `users.id` ON DELETE SET NULL, nullable)
- `created_at` (DateTime UTC)

### 8. `damage_reports` (`DamageReport`)
- `id` (PK, Integer)
- `inspection_id` (FK -> `inspections.id` ON DELETE CASCADE, indexed)
- `booking_id` (FK -> `bookings.id` ON DELETE CASCADE, indexed)
- `vehicle_id` (FK -> `vehicles.id` ON DELETE RESTRICT, indexed)
- `before_image_id` (FK -> `inspection_images.id` ON DELETE SET NULL, nullable)
- `after_image_id` (FK -> `inspection_images.id` ON DELETE SET NULL, nullable)
- `damage_type` (String(80), not null)
- `vehicle_zone` (String(80), not null)
- `severity` (String(24), default `'minor'`)
- `ai_confidence` (Float, nullable)
- `ai_observation_label` (String(120), default `'Potential damage observation - requires human verification'`)
- `ai_description` (Text, nullable)
- `bounding_box_json` (JSON, nullable)
- `review_status` (String(32), default `'pending_review'`, indexed)
- `reviewed_by_admin_id` (FK -> `users.id` ON DELETE SET NULL, nullable)
- `admin_notes` (Text, nullable)
- `estimated_repair_cost` (Numeric(10, 2), nullable)
- `reviewed_at` (DateTime UTC, nullable)
- `created_at`, `updated_at` (DateTime UTC)

### 9. `chat_messages` (`ChatMessage`)
- `id` (PK, Integer)
- `user_id` (FK -> `users.id` ON DELETE CASCADE, indexed, nullable)
- `session_id` (String(64), indexed, not null)
- `sender_role` (String(24), not null) — `user | assistant | system`
- `message_text` (Text, not null)
- `context_json` (JSON, nullable)
- `is_fallback` (Boolean, default `False`)
- `created_at` (DateTime UTC)

### 10. `notifications` (`Notification`)
- `id` (PK, Integer)
- `user_id` (FK -> `users.id` ON DELETE CASCADE, indexed)
- `title` (String(160), not null)
- `message` (Text, not null)
- `notification_type` (String(40), default `'system'`)
- `related_entity_type` (String(40), nullable)
- `related_entity_id` (Integer, nullable)
- `is_read` (Boolean, default `False`, indexed)
- `created_at` (DateTime UTC)

### 11. `revoked_tokens` (`RevokedToken`) *(Added in Module 4)*
- `id` (PK, Integer)
- `jti` (String(64), unique, indexed, not null)
- `token_type` (String(16), not null) — `access | refresh`
- `user_id` (FK -> `users.id` ON DELETE CASCADE, nullable)
- `revoked_at` (DateTime UTC, not null)
- `expires_at` (DateTime UTC, nullable)
