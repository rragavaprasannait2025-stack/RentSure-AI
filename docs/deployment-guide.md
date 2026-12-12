# RentSure AI — Production Deployment Readiness Guide

This document describes how to deploy the existing **RentSure AI** architecture across **Vercel** (frontend), **Render** (backend), and a **managed persistent database** (such as PostgreSQL).

> **Important Status Note:** The RentSure AI codebase has been verified locally in development and test modes. Live cloud deployment to Vercel/Render has **not** been executed; the instructions and requirements below document the production readiness configuration and prerequisites.

---

## 1. Architecture Summary for Hosting

- **Frontend (`frontend/`)**: React 19 + Vite 6 + Tailwind CSS v4 static SPA bundle (`npm run build` outputs to `frontend/dist/`). Configured with [frontend/vercel.json](../frontend/vercel.json) SPA fallback rewrites so direct navigation or page reloads on routes like `/vehicles`, `/bookings/3`, or `/admin` work cleanly.
- **Backend (`backend/`)**: Python 3.13 + Flask + SQLAlchemy + Flask-JWT-Extended REST API (`run:app`).
- **Database**: Local SQLite (`rentsure_dev.db`) is suitable **only** for local development/hackathon demos. Production hosting requires a persistent managed database (`postgresql+psycopg2://...` or compatible MySQL).
- **Uploads (`UPLOAD_FOLDER`)**: Vehicle photos and private Condition Passport inspection images are written to disk (`uploads/vehicles` and `uploads/inspections`). Because container filesystems on Render are ephemeral across deploys/restarts, production requires a **persistent Render Disk** (single-instance) or external cloud object storage (e.g., S3, GCS, Cloudflare R2).

---

## 2. Backend Deployment (Render Web Service)

### Service Settings
- **Root Directory**: `backend`
- **Runtime**: Python 3.13
- **Build Command**:
  ```bash
  pip install -r requirements.txt && pip install gunicorn psycopg2-binary
  ```
- **Start Command**:
  ```bash
  gunicorn run:app --bind 0.0.0.0:$PORT --workers 2 --threads 4
  ```
- **Health Check Path**: `/api/health`

### Required Production Environment Variables
When `FLASK_ENV=production`, `validate_production_config()` in `backend/app/config/settings.py` refuses to boot unless explicit non-default values are configured for:

| Variable | Description | Example / Requirement |
| :--- | :--- | :--- |
| `FLASK_ENV` | Runtime mode | `production` |
| `FLASK_DEBUG` | Debug toggle | `0` |
| `SECRET_KEY` | Flask app secret | Strong random 32+ byte secret |
| `JWT_SECRET_KEY` | JWT signing secret | Separate strong random 32+ byte secret |
| `DATABASE_URL` | Managed PostgreSQL URI | `postgresql+psycopg2://user:pass@host:5432/rentsure` |
| `CORS_ORIGINS` | Allowed frontend origin(s) | `https://your-app.vercel.app` |
| `UPLOAD_FOLDER` | Persistent mount path | `/var/data/uploads` (mounted Render Disk) |
| `RENTAL_TAX_RATE` | Decimal tax rate | `0.10` |
| `RENTAL_CURRENCY` | ISO currency code | `USD` |
| `GEMINI_API_KEY` | Server-side Gemini key *(optional)* | Leave blank to run in manual/fallback mode |
| `GEMINI_MODEL` | Gemini model ID | `gemini-2.5-flash` |
| `GEMINI_TIMEOUT_SECONDS` | API timeout | `30` |

### Database Initialization & Admin Provisioning on Production
1. `backend/app/__init__.py` calls `db.create_all()` on startup to initialize missing tables on a fresh PostgreSQL database (`db.py` skips SQLite `PRAGMA foreign_keys=ON` automatically on non-SQLite drivers).
2. For ongoing production schema evolution across releases, introduce **Flask-Migrate / Alembic** rather than relying solely on `db.create_all()` and SQLite compatibility shims.
3. Never hardcode production admin passwords. Provision the initial administrator from a secure Render shell with `DEV_ADMIN_PASSWORD` or an explicit argument:
   ```bash
   python -m app.utils.seed --mint-dev-admin-token --admin-email ops@yourdomain.com
   ```
4. Seed initial fleet vehicles via the admin portal (`/admin/vehicles/new`) or a deliberate one-time script (`FLASK_ENV=production` skips automatic dev vehicle seeding in `run.py`).

### Persistent Image Storage Consideration
- Local filesystem uploads (`UPLOAD_FOLDER`) do not survive ephemeral container restarts and cannot be shared across multiple backend instances.
- Attach a **Render Persistent Disk** mounted at your configured `UPLOAD_FOLDER` for single-instance deployments, or refactor `vehicle_service.py` and `inspection_service.py` to store binaries in S3/GCS/R2 for multi-worker/multi-region scaling.

### Rate Limiting Consideration
- The Module 6 `/api/assistant/*` sliding-window limiter (`enforce_rate_limit`) currently stores timestamps in process memory. In multi-worker Gunicorn deployments, configure Redis-backed rate limiting if strict global cross-worker throttling is required.

---

## 3. Frontend Deployment (Vercel)

### Project Settings
- **Root Directory**: `frontend`
- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **SPA Routing**: Handled automatically by `frontend/vercel.json`.

### Required Frontend Environment Variables
Never put `GEMINI_API_KEY`, `SECRET_KEY`, or `JWT_SECRET_KEY` in Vercel environment variables (`VITE_*` variables are compiled into public browser JavaScript).

| Variable | Description | Example |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Deployed Flask API base URL | `https://rentsure-api.onrender.com/api` |
| `VITE_APP_NAME` | Application brand label | `RentSure AI` |

---

## 4. Pre-Deployment Verification Checklist

- [ ] `FLASK_ENV=production` and `FLASK_DEBUG=0` set on backend host.
- [ ] Unique `SECRET_KEY` and `JWT_SECRET_KEY` configured (never dev defaults).
- [ ] Managed PostgreSQL `DATABASE_URL` connected and persistent disk attached at `UPLOAD_FOLDER`.
- [ ] `CORS_ORIGINS` matches exact deployed Vercel URL (no wildcard `*` with credentials).
- [ ] `GET /api/health` returns `200 OK` with `"database": { "status": "connected" }`.
- [ ] Refreshing a deep frontend route (e.g., `https://your-app.vercel.app/admin`) loads the React app cleanly via `vercel.json`.
