# RentSure AI — Hackathon Pitch, Demo Script & Submission Pack

---

## 1. 60-Second Pitch

> "Renting a car today suffers from a trust gap: pricing is opaque until checkout, availability is confusing, and returning a vehicle often leads to stressful disputes over whether a scratch was already there before the trip.
>
> **RentSure AI** closes that trust gap. It is a full-stack intelligent vehicle rental platform built around our signature innovation: the **AI Vehicle Condition Passport**. Before a trip starts, renters capture guided photographs across six vehicle angles. At return, they upload matching after-trip photos. Our server-side Gemini Vision engine compares matching angles and highlights potential differences—while strictly keeping final decisions in the hands of a human administrator so customers are never automatically blamed or charged by an algorithm.
>
> Combined with server-calculated transparent pricing, simulated demo checkout, a grounded AI rental assistant, and a unified administrator control center, RentSure AI makes vehicle rentals fairer, safer, and easier to audit from pickup to return."

---

## 2. Concise Submission Form Description

**RentSure AI** (*Smart Rentals. Transparent Protection.*) is an AI-assisted vehicle rental and condition-protection platform built with React, Vite, Tailwind CSS, Python/Flask, SQLAlchemy, and server-side Google Gemini integration. Beyond browsing real fleet inventory, verifying live date availability, calculating transparent backend quotes, and completing simulated reservations, RentSure AI introduces the **AI Vehicle Condition Passport**: customers capture separate pre-rental and post-rental vehicle photos across six required angles, optional server-side Gemini Vision highlights potential visual differences with confidence and lighting/angle limitations, and human administrators review and decide every observation without automated billing or customer penalties.

---

## 3. 9-Slide Presentation Outline

1. **Problem Statement**: Customers and fleet operators face hidden fees, booking conflicts, and high-friction damage disputes during vehicle handover and return.
2. **Problems in Conventional Rentals**: Paper checklists get lost, unorganized photos lack angle matching or timestamps, and disputes rely on subjective claims with poor audit trails.
3. **The RentSure AI Solution**: End-to-end rental workflow pairing server-authoritative booking/pricing with transparent condition evidence and unified operations tooling.
4. **Differentiator — AI Vehicle Condition Passport**: Guided 6-angle before-and-after capture (`front`, `rear`, `left_side`, `right_side`, `front_left`, `front_right`), private ownership-checked image storage, side-by-side comparison, printable passport report, and mandatory human-admin oversight.
5. **AI Rental Assistant & Smart Recommendations**: Grounded assistant backed by persisted user conversation threads, prompt-injection guards, rate limiting, and deterministic database-backed filtering (`availability` + `pricing` + transparent match scoring).
6. **Technical Architecture**: React 19 + Vite 6 + Tailwind CSS v4 frontend; Flask + SQLAlchemy + JWT (`scrypt` hashing + token revocation blocklist) backend; 10 relational models; isolated server-side Gemini AI boundary with graceful fallback.
7. **Security & Fairness Principles**: Database-verified `@admin_required` RBAC, server-side Decimal pricing, idempotent simulated payments (no real card collection), protected image routes (no path traversal), and strict separation between AI visual suggestions and financial records.
8. **Live Demo Sequence**: Customer discovery -> booking & simulated payment -> before/after Condition Passport -> AI fallback & printable report -> AI Assistant -> Admin Control Center overview, inspection review & customer directory.
9. **Future Scope**: Managed PostgreSQL + cloud object storage (S3/GCS/R2) for multi-instance hosting, Alembic migrations, Redis rate limiting, and optional payment gateway integration when moving beyond prototype scope.

---

## 4. 3-Minute Live Demo Script (Works Without a Live `GEMINI_API_KEY`)

1. **0:00 – 0:25 | Landing & Live Health (`/`)**
   - Show the RentSure AI home page and point out the live `API Connected · 200 OK` badge and isolated `AI Service Boundary` status (`Fallback Ready` when no Gemini key is configured).
2. **0:25 – 1:05 | Customer Discovery, Quote & Simulated Checkout (`/vehicles` -> `/booking/1` -> `/checkout/:id`)**
   - Sign in or register a customer, filter `/vehicles` (e.g., Hybrid / SUV), open a vehicle detail page, choose pickup/return dates, and highlight transparent server-calculated subtotal + 10% tax + total.
   - Complete the demo payment (`Demo Payment — No Real Money Charged`) to confirm the reservation.
3. **1:05 – 1:55 | AI Vehicle Condition Passport (`/bookings/:id/inspection/before` -> `/after` -> `/inspections/:id/report`)**
   - Open **Before Passport**, upload photos across the 6 angles, and submit to lock baseline condition.
   - Open **After Passport**, upload post-rental photos, submit, and click **Run AI Comparison** — show how the platform degrades honestly into **Manual Review Required** mode when Gemini is unconfigured without fabricating fake AI findings, and open the **Printable Report** with the mandatory fairness notice.
4. **1:55 – 2:25 | AI Rental Assistant & Smart Recommendations (`/assistant`)**
   - Send a question in the Rental Assistant showing persisted conversation history grounded in real fleet inventory, then click **Find Matching Vehicles** with a budget/category preference to show deterministic fit scores and server-estimated totals.
5. **2:25 – 3:00 | Administrator Control Center (`/admin`)**
   - Sign in as an administrator to show `/admin` KPI cards, simulated ledger clarity, charts, and paginated activity.
   - Jump into `/admin/bookings/:id` (showing linked Condition Passport inspections), `/admin/inspections/:id` (recording an admin review note and `Admin Reviewed` decision without mutating payment totals), `/admin/vehicles`, `/admin/payments`, and `/admin/customers`.

---

## 5. Implemented Features (Verified)

- Customer registration, login, JWT access + refresh tokens, token revocation on logout, profile & password updates.
- Vehicle discovery catalog with live search, category/transmission/fuel/seat/price filters, sorting, pagination, and gallery detail pages.
- Backend availability overlap checking and Decimal rental pricing engine (`daily_rate * days` + configurable `RENTAL_TAX_RATE`).
- Reservation creation, customer cancellation rules, and idempotent simulated payment ledger (`is_simulated=True`, zero real card fields).
- Guided 6-angle Pre-Rental and Post-Rental Condition Passports, strict file signature/MIME/size validation, private image access routes, Gemini comparison + manual fallback, printable report, and administrator review audit trail.
- Grounded AI Rental Assistant with per-user conversation persistence, ownership enforcement, prompt-injection guard, sliding-window rate limiting, and deterministic Smart Vehicle Recommendations.
- Unified Administrator Control Center (`/admin`, `/admin/vehicles`, `/admin/bookings`, `/admin/payments`, `/admin/inspections`, `/admin/customers`) with charts, date-range filtering, pagination, and confirmation dialogs.

---

## 6. Known Limitations (Honest Disclosure)

- **Simulated Payments Only**: Checkout is a hackathon demo workflow (`is_simulated=True`); no real money or payment card credentials are collected or processed.
- **Gemini Configuration**: Live AI visual comparison and conversational responses require a valid server-side `GEMINI_API_KEY`; without it, both systems operate in verified manual/deterministic fallback modes (and live external Gemini API calls were not executed in our automated tests).
- **Human Verification Required**: Preliminary AI damage observations never establish liability or automatically charge customers; human administrator review is mandatory.
- **Hackathon Storage & Rate Limiting**: Local development uses SQLite, local `uploads/` storage, and in-process memory for assistant rate limiting; production hosting requires managed PostgreSQL, persistent disk or cloud object storage, and shared rate-limit storage.
