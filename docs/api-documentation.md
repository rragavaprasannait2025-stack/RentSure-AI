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

---

## Implemented in Module 1 (Foundation)

| Method | Endpoint | Description | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/` | Service metadata and active module phase | Implemented |
| `GET` | `/api/health` | Backend health, SQLite connection, registered table list, and safe AI config status | Implemented |

---

## Planned API Contracts (Modules 2–7)

### Authentication (Module 2 / 4)
- `POST /api/auth/register` — Register a customer account
- `POST /api/auth/login` — Authenticate and issue JWT access token
- `POST /api/auth/logout` — Invalidate or clear client session
- `GET /api/auth/me` — Retrieve authenticated user profile

### Vehicles (Module 3 & 7)
- `GET /api/vehicles` — List/filter available vehicles
- `GET /api/vehicles/:id` — Retrieve vehicle details and gallery images
- `POST /api/admin/vehicles` — Create a new vehicle (Admin)
- `PUT /api/admin/vehicles/:id` — Update vehicle attributes or availability status (Admin)

### Bookings (Module 4)
- `POST /api/bookings` — Validate availability, compute server-side pricing, and create booking + simulated payment
- `GET /api/bookings` — List authenticated customer's booking history
- `GET /api/bookings/:id` — Retrieve booking details

### Inspections — AI Vehicle Condition Passport (Module 5)
- `POST /api/inspections` — Initialize a `pre_rental` or `post_rental` inspection for a booking
- `POST /api/inspections/:id/images` — Upload `before` or `after` inspection photographs
- `POST /api/inspections/:id/analyze` — Run AI comparison to generate potential damage observations
- `GET /api/inspections/:id` — Retrieve inspection record, images, and observations

### AI Assistant & Recommendations (Module 6)
- `POST /api/ai/chat` — Conversational rental assistant with graceful fallback
- `POST /api/ai/recommendations` — Vehicle recommendations based on trip requirements

### Admin Governance (Module 7)
- `GET /api/admin/dashboard` — Fleet, booking, and pending review summary metrics
- `GET /api/admin/bookings` — View all customer bookings
- `GET /api/admin/inspections` — View all inspection sessions
- `PATCH /api/admin/damage-reports/:id/review` — Mandatory human admin approval/dismissal of AI damage observations
