# RentSure AI

**Smart Rentals. Transparent Protection.**

RentSure AI is an intelligent vehicle rental platform built around the **AI Vehicle Condition Passport**—documenting vehicle condition with separate before-and-after inspection photos, highlighting potential damage observations with AI, and requiring human administrator verification before any damage claim decision.

---

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS v4, React Router, Axios, Lucide React
- **Backend**: Python 3.13, Flask, Flask-CORS, Flask-SQLAlchemy, SQLAlchemy, Flask-JWT-Extended
- **Database**: SQLite (hackathon prototype) with portable SQLAlchemy models ready for PostgreSQL/MySQL
- **AI Layer**: Isolated server-side Google Gemini integration boundary with graceful fallback

---

## Project Structure

```text
├── frontend/                  # React + Vite + Tailwind CSS client
├── backend/                   # Flask REST API, SQLAlchemy models, AI service boundary, tests
├── database/                  # Schema documentation (schema.md)
├── docs/                      # Architecture, API contracts, and modular roadmap
├── .env.example               # Shared environment variable reference
└── .gitignore
```

---

## Quick Start (Local Development)

### 1. Environment Configuration
Copy `.env.example` values into `backend/.env` and `frontend/.env` as needed (defaults work out of the box for local development with SQLite).

### 2. Backend Setup & Run
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python run.py
```
Backend runs at `http://localhost:5000`. Verify health at `http://localhost:5000/api/health`.

### 3. Frontend Setup & Run
```powershell
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`.

### 4. Run Backend Tests
```powershell
cd backend
.\venv\Scripts\python.exe -m pytest -v
```

---

## Current Milestone
- **Module 1 (Foundation & Architecture)** is complete and verified.
- Modules 2–8 will be built incrementally upon approval.
