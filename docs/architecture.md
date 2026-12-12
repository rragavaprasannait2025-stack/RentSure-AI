# RentSure AI — System Architecture

## 1. High-Level Overview

RentSure AI follows a decoupled client-server REST architecture designed for rapid hackathon iteration and clean production migration:

- **Frontend (`frontend/`)**: React 19 SPA built with Vite and Tailwind CSS v4. Communicates with the backend exclusively through `frontend/src/services/api.js` using Axios. Contains zero API secrets.
- **Backend (`backend/`)**: Modular Flask application factory (`app/__init__.py`) separating configuration (`app/config`), ORM models (`app/models`), REST blueprints (`app/routes`), business logic (`app/services`), isolated Gemini AI wrappers (`app/ai`), and response helpers (`app/utils`).
- **Database (`database/`)**: SQLAlchemy 2.x ORM targeting SQLite locally (`rentsure_dev.db`) with foreign-key enforcement enabled and portable column definitions for PostgreSQL/MySQL deployment.

---

## 2. Core Architectural Principles & Business Guardrails

1. **Server-Side Authority**: Availability checks and rental price calculations live exclusively in the Flask backend (`bookings` service in Module 4).
2. **Separated Condition Evidence**: Pre-rental (`before`) and post-rental (`after`) inspection photographs are stored as distinct `InspectionImage` records under `backend/uploads/inspections/` and linked by `image_stage`.
3. **Human-in-the-Loop AI Safety**: `app/ai/gemini_service.py` isolates all Google Gemini API access on the server. AI findings are persisted as `DamageReport` observations labeled `"Potential damage observation - requires human verification"` and require explicit administrator review before any claim decision.
4. **Graceful AI Degradation**: When `GEMINI_API_KEY` is missing or the external AI endpoint fails, `graceful_fallback_response()` returns structured status metadata so booking and human inspection workflows continue uninterrupted.

---

## 3. UI/UX Design System

Shared design tokens live in `frontend/src/styles/tokens.css` and Tailwind v4 `@theme` in `frontend/src/index.css`:

| Token | Hex | Usage |
| :--- | :--- | :--- |
| Primary Navy | `#101828` | Primary brand identity, headings, dark accents |
| Secondary Royal Blue | `#2563EB` | Primary actions, active states, links |
| Accent Cyan | `#06B6D4` | AI Condition Passport highlights & telemetry accents |
| Background | `#F8FAFC` | Application canvas |
| Surface / Cards | `#FFFFFF` | Elevated cards and panels |
| Secondary Text | `#64748B` | Captions, metadata, helper copy |
| Success / Warning / Danger | `#16A34A` / `#F59E0B` / `#DC2626` | Health, review, and alert states |
