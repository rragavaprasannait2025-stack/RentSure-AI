# RentSure AI

**Smart Rentals. Transparent Protection.**

RentSure AI is a full-stack intelligent vehicle rental platform built to replace opaque rental pricing, booking conflicts, and stressful return disputes with transparent server-calculated quotes, grounded vehicle discovery, and our signature innovation: the **AI Vehicle Condition Passport**.

---

## 1. Project Overview

### Problem Statement
Conventional vehicle rental workflows suffer from two major trust gaps:
1. Customers often encounter unclear pricing totals, inconsistent vehicle availability, and generic fleet catalogs before booking.
2. Vehicle condition handovers rely on fragmented paper checklists or unorganized photos, resulting in disputed scratches, dents, or wear-and-tear claims after return.

### Proposed Solution & Differentiators
RentSure AI connects **customers**, **fleet administrators**, and **server-side AI assistance** in one transparent workflow:
- **AI Vehicle Condition Passport**: Guided 6-angle pre-rental (*before*) and post-rental (*after*) photographic documentation stored privately per booking, paired with optional server-side Gemini Vision comparison and a mandatory **human-in-the-loop administrator review** policy.
- **Fairness Guarantee**: AI outputs are always labeled *"Potential damage observation - requires human verification"* and **never** automatically accuse a customer or modify payments.
- **Server-Authoritative Booking & Pricing**: Availability overlap validation and Decimal pricing calculations happen exclusively on the backend.
- **Grounded AI Rental Assistant & Smart Recommendations**: Customer-scoped chat history plus deterministic vehicle recommendations backed by live database inventory, availability, and pricing services—continuing to work even when `GEMINI_API_KEY` is not configured.

### Target Users
- **Renters** (students, commuters, travelers) seeking transparent pricing and documented protection against unfair damage claims.
- **Rental Administrators & Fleet Operators** needing unified control over vehicles, reservations, simulated payment ledgers, condition inspections, and customer history.

---

## 2. Implemented Features

1. **Vehicle Discovery & Fleet Administration** (`/vehicles`, `/vehicles/:id`, `/admin/vehicles`)
   - Live search, category/transmission/fuel/seat/price-range filters, sorting, and pagination.
   - Admin CRUD, operational status management (`available`, `rented`, `maintenance`, `retired`), safe retirement when historical bookings exist, and validated vehicle image uploads.
2. **Authentication & Role-Based Authorization** (`/login`, `/register`, `/profile`)
   - Customer registration and login using Werkzeug `scrypt` password hashing, JWT access + refresh tokens, and database-backed token revocation on logout.
   - Strict database-verified `@admin_required` protection on all administrative routes; public registration never creates admin accounts.
3. **Booking Availability & Server-Side Pricing Engine** (`/booking/:vehicleId`, `/bookings`, `/bookings/:bookingId`)
   - Rejects past dates, enforces `return_date > pickup_date` and maximum duration rules, checks date overlaps against `pending_payment` / `confirmed` / `active` bookings, and blocks `maintenance`/`retired` vehicles.
   - Computes `subtotal`, configurable `RENTAL_TAX_RATE`, and `total_amount` strictly on the server with `Decimal` precision.
4. **Simulated Payment Workflow** (`/checkout/:bookingId`, `/payment/result/:bookingId`, `/admin/payments`)
   - Clearly labeled **`Demo Payment — No Real Money Charged`** (`is_simulated=True`) with idempotency keys, simulated success/failure outcomes, atomic booking confirmation, and explicit rejection of real card fields (`card_number`, `cvv`, `expiry`, `pin`).
5. **AI Vehicle Condition Passport & Human Review** (`/bookings/:bookingId/inspection/before`, `/after`, `/inspections/:id`, `/inspections/:id/report`, `/admin/inspections/:id`)
   - Separate `pre_rental` and `post_rental` stages requiring 6 exterior angles (`front`, `rear`, `left_side`, `right_side`, `front_left`, `front_right`, plus optional `dashboard_interior`).
   - Validates extension, MIME type, <= 5 MB file size, and binary magic bytes; stores files outside public static directories with UUID filenames and ownership-checked serving (`/api/inspections/<id>/images/<image_id>/file`).
   - Compares matched before/after pairs via server-side Gemini Vision when `GEMINI_API_KEY` is configured, or enters `fallback_manual_review` honestly without fabricating findings.
   - Generates a printable Condition Passport report and lets admins verify, dismiss, or request further evidence with timestamped audit notes.
6. **AI Rental Assistant & Smart Recommendations** (`/assistant`)
   - Authenticated per-user chat threads persisted in `chat_messages`, protected against cross-user access, prompt injection, and bursts via sliding-window rate limiting (`ASSISTANT_RATE_LIMIT_MAX`, `ASSISTANT_RATE_LIMIT_WINDOW_SECONDS`).
   - Deterministic fallback assistant answers and deterministic (`0–100`) vehicle recommendation scoring backed by live fleet/availability/pricing queries.
7. **Unified Administrator Control Center** (`/admin`, `/admin/customers`)
   - Real-time KPI summary cards, date-range filtering, database-backed charts, paginated recent booking/inspection activity, booking status transition confirmation modals, linked Condition Passport reviews, and a privacy-safe Customer Directory (`password_hash` and tokens never exposed).

---

## 3. Technology Stack

- **Frontend**: React 19, Vite 6, Tailwind CSS v4, React Router v7, Axios, Lucide React
- **Backend**: Python 3.13, Flask, Flask-CORS, Flask-SQLAlchemy, SQLAlchemy 2, Flask-JWT-Extended, python-dotenv
- **Database**: SQLite (`rentsure_dev.db` for local hackathon development; portable SQLAlchemy models ready for PostgreSQL/MySQL)
- **AI Layer**: Server-side Google Gemini REST integration (`backend/app/ai/gemini_service.py`) with strict JSON validation and graceful fallback
- **Testing**: `pytest` (29 backend integration/security/unit tests) + Vite production build + live browser verification

---

## 4. Project Structure & Architecture

```text
├── frontend/                  # React + Vite + Tailwind CSS SPA (Vercel-ready via vercel.json)
│   ├── src/
│   │   ├── components/        # Reusable UI, auth route guards, pagination, protected images
│   │   ├── context/           # App metadata, health check, and JWT auth state
│   │   ├── features/          # Modular domain components (vehicles, bookings, inspections, assistant, admin)
│   │   ├── layouts/           # MainLayout and AdminLayout (sidebar + responsive mobile pills)
│   │   ├── pages/             # Customer pages & /admin/* operational pages
│   │   └── services/          # Axios API client & per-module service wrappers
│   └── vercel.json            # SPA client-side routing rewrite
├── backend/                   # Flask REST API factory, SQLAlchemy ORM, services, AI boundary, tests
│   ├── app/
│   │   ├── ai/                # Server-side Gemini comparison & assistant boundary
│   │   ├── config/            # Development, Testing, and Production config validation
│   │   ├── models/            # 10+ relational tables (Users, Vehicles, Bookings, Payments, Inspections, DamageReports, ChatMessages, Notifications, RevokedTokens)
│   │   ├── routes/            # Blueprints registered under /api
│   │   ├── services/          # Business logic, Decimal pricing, availability, admin aggregations, assistant grounding
│   │   └── utils/             # Auth decorators, JSON envelopes, CLI dev admin seeding
│   ├── uploads/               # Private runtime storage (gitignored except .gitkeep)
│   ├── tests/                 # Deterministic pytest suite (test_foundation, test_vehicles, test_auth_bookings_payments, test_inspections, test_assistant, test_admin)
│   └── run.py                 # Entry point & dev vehicle seeder
├── database/schema.md         # Complete entity and relationship reference
└── docs/
    ├── architecture.md        # System design & module boundaries
    ├── api-documentation.md   # REST endpoints, payloads, permissions & error codes
    ├── deployment-guide.md    # Vercel + Render + PostgreSQL + persistent storage guide
    ├── development-plan.md    # 8-module milestone tracker
    └── hackathon-presentation.md # 60s pitch, 3-minute demo script & slide outline
```

---

## 5. Local Installation & Startup (Windows PowerShell)

### 1. Environment Configuration
Defaults in `.env.example` and `backend/.env.example` work locally out of the box with SQLite and deterministic AI fallback. Copy or create `backend/.env` and `frontend/.env` as needed:
- Never commit `.env` files or expose `GEMINI_API_KEY`, `SECRET_KEY`, or `JWT_SECRET_KEY` in `frontend/.env`.

### 2. Backend Setup & Run
```powershell
Set-Location backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
.\venv\Scripts\python.exe run.py
```
- Runs at `http://localhost:5000` (health check at `http://localhost:5000/api/health`).
- Initializes `backend/rentsure_dev.db` and seeds 6 initial fleet vehicles automatically when the `vehicles` table is empty in development mode.

### 3. Create a Development Administrator Account
Public `/api/auth/register` strictly creates `customer` accounts. Provision a local admin safely via CLI:
```powershell
Set-Location backend
.\venv\Scripts\python.exe -m app.utils.seed --mint-dev-admin-token --admin-email admin@rentsure.ai --admin-password YourDevPassword123
```
*(If `--admin-password` and `DEV_ADMIN_PASSWORD` are omitted, a one-time random password is generated and printed once to stdout.)*

### 4. Frontend Setup & Run
```powershell
Set-Location frontend
npm install
npm run dev
```
- Runs at `http://localhost:5173`.

### 5. Verification Commands
**Backend test suite (`pytest`)**:
```powershell
Set-Location backend
.\venv\Scripts\python.exe -m pytest -v
```
**Frontend production build**:
```powershell
npm run build --prefix frontend
```

---

## 6. Step-by-Step Demo Flow (No `GEMINI_API_KEY` Required)

1. Open `http://localhost:5173/` and confirm the **API Connected · 200 OK** status card.
2. Register a new customer at `/register`, browse `/vehicles` with category/price filters, and open a vehicle detail page.
3. Click **Check Dates & Reserve Vehicle**, select future dates to view the server-calculated price breakdown, and submit to `/checkout/:bookingId`.
4. Complete the **Demo Payment — No Real Money Charged** checkout (`Simulate Payment Success`).
5. On `/bookings/:bookingId`, open **Before Passport**, upload photos for all 6 required angles, and submit.
6. Open **After Passport**, upload post-rental photos for all 6 angles, submit, click **Run AI Comparison** (demonstrating honest `Manual Review Required` fallback when `GEMINI_API_KEY` is blank), and view the printable Condition Passport report (`/inspections/:id/report`).
7. Visit `/assistant` to ask rental questions (grounded deterministic fallback responses + persisted thread history) and run **Smart Vehicle Recommendations**.
8. Sign out, sign in at `/login` with your CLI-created administrator account, and walk through `/admin` (KPIs, charts, date filters), `/admin/vehicles`, `/admin/bookings`, `/admin/payments`, `/admin/inspections/:id` (recording human verification notes), and `/admin/customers`.

---

## 7. Deployment Readiness

See [docs/deployment-guide.md](./docs/deployment-guide.md) for full **Vercel + Render + PostgreSQL** setup instructions, production environment validation rules, persistent upload disk requirements, and pre-deploy checklists.

---

## 8. Limitations & Hackathon Scope Disclosures

- **Simulated Payments**: All payment transactions (`is_simulated=True`) are demo records only; no real payment gateway is integrated and real card credentials are rejected.
- **Gemini Availability**: Live Gemini Vision and conversational responses require a valid server-side `GEMINI_API_KEY`. Automated tests mock Gemini responses; live external Gemini API calls were not exercised in local verification without a key.
- **Mandatory Human Review**: AI observations are preliminary visual findings that never automatically charge customers or establish liability.
- **Prototype Storage & Throttling**: Local development uses SQLite, local disk uploads (`backend/uploads/`), and an in-memory per-process rate limiter; production multi-instance deployments require managed PostgreSQL, persistent/object storage, Alembic migrations, and Redis-backed rate limiting.

---

## 9. Development Status

- **Modules 1–8**: Completed and verified locally (`29/29` backend tests passing, clean Vite production build, end-to-end desktop & mobile browser QA).
