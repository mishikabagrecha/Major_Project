# CyberShield AI — Cyber Incident Copilot

> **Academic Prototype — Phase 2: FastAPI + PostgreSQL Backend Connected**
> Prototype cybersecurity incident reporting, tracking, and heuristic Copilot analysis platform with full database persistence and configurable demo mode.

---

## Overview

CyberShield AI is an intelligent cybersecurity incident reporting, tracking, and triage platform. It demonstrates how an AI-assisted incident copilot helps students and organizational users report, triage, and understand cyber incidents using plain-language guidance, automated heuristic indicators, and interactive remediation checklists.

### Architecture
- **Frontend**: React 18 + Vite + TypeScript, dark SOC design system, Recharts, Zustand, Lucide icons.
- **Backend**: Python 3, FastAPI, Pydantic v2, SQLAlchemy 2.0 (async), asyncpg, bcrypt, python-jose (JWT).
- **Database**: PostgreSQL 16 with UUID primary keys, foreign keys, cascade rules, indexes, and Alembic migrations.
- **Operational Mode**: Dual-mode architecture supporting live FastAPI + PostgreSQL persistence (`VITE_API_MODE=api`) or self-contained in-browser simulation (`VITE_API_MODE=mock`).

---

## Quick Start

### 1. Prerequisites
- **Node.js**: v18+ and **npm**: v9+
- **Python**: 3.10+ (tested with Python 3.14)
- **PostgreSQL**: 16+ running locally on port 5432

### 2. Backend Setup

```bash
# Navigate to the backend directory
cd backend

# Create and activate Python virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Ensure PostgreSQL database exists
createdb cybershield
createdb cybershield_test

# Run Alembic migrations (tables also auto-initialize on startup)
alembic upgrade head

# Start FastAPI server on port 8000
python3 -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

The interactive OpenAPI documentation is available at: **http://localhost:8000/docs**

### 3. Frontend Setup

```bash
# In project root
npm install

# Start Vite frontend
npm run dev
```

The frontend application runs at: **http://localhost:5174** (or `http://localhost:5173`).

---

## Demo Accounts

Both standard student and SOC analyst roles are pre-seeded in PostgreSQL:

| Account | Email | Password | Role | Access Scope |
|---------|-------|----------|------|--------------|
| **Alice Chen** | `alice@university.edu` | `password123` | Student / User | Dashboard, My Incidents, Report Incident, Copilot |
| **Bob Martinez** | `bob.analyst@cyberdefense.org` | `analyst123` | SOC Analyst | All Incidents, Analyst Console, Triage Queue, Notes |
| **Alice (Demo)** | `alice@demo.cybershield` | `demo1234` | Student / User | One-click Demo Entry button on landing page |
| **Marcus (Demo)**| `analyst@demo.cybershield` | `demo1234` | SOC Analyst | Analyst triage testing |

---

## Automated Tests

Run the backend test suite verifying authentication, access control boundaries, CRUD operations, and heuristic analysis:

```bash
cd backend
PYTHONPATH=".." ./venv/bin/pytest -v
```

All 15 integration tests verify against an isolated PostgreSQL test database (`cybershield_test`).

---

## API Contracts Reference

All endpoints conform to `/api/v1` and return structured JSON responses:

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `POST` | `/api/v1/auth/register` | Register new account and return JWT | None |
| `POST` | `/api/v1/auth/login` | Authenticate and issue Bearer token + HttpOnly cookie | None |
| `GET` | `/api/v1/auth/me` | Fetch active user profile | Bearer / Cookie |
| `POST` | `/api/v1/auth/logout` | Revoke session cookie | Optional |
| `GET` | `/api/v1/incidents` | List incidents (user scoped vs. analyst broad view, filters, search, pagination) | User / Analyst |
| `POST` | `/api/v1/incidents` | Create incident report with auto-generated incident number | User / Analyst |
| `GET` | `/api/v1/incidents/{id}` | Retrieve incident details, evidence, analysis, and notes | Owner / Analyst |
| `PATCH` | `/api/v1/incidents/{id}/status` | Update incident status and record audit history | Analyst / Admin |
| `POST` | `/api/v1/incidents/{id}/notes` | Append internal/external SOC analyst note | Analyst / Admin |
| `POST` | `/api/v1/incidents/{id}/evidence` | Upload evidence file with size and extension validation | Owner / Analyst |
| `GET` | `/api/v1/incidents/{id}/analysis` | Retrieve heuristic copilot threat analysis and checklist | Owner / Analyst |
| `POST` | `/api/v1/incidents/{id}/analyze` | Trigger incident copilot threat assessment and recommendations | Owner / Analyst |
| `PATCH` | `/api/v1/incidents/{id}/recommendations/{rec_id}` | Toggle remediation checklist item completion | User / Analyst |
| `GET` | `/api/v1/dashboard/summary` | Aggregate metric cards, category distribution, status breakdown, and activity feed | User / Analyst |
| `GET` | `/health` | System health and database connectivity probe | None |

---

## Security Implementation

- **Password Hashing**: Salted bcrypt rounds with `bcrypt` library.
- **Authorization Scoping**: Standard users can strictly access only their own incidents. Analysts and administrators possess system-wide incident visibility and status management permissions.
- **Tokens & Cookies**: Dual authentication strategy supporting Bearer headers for API clients and HttpOnly, SameSite cookies.
- **File Upload Protection**: Whitelisted extensions (`.pdf`, `.png`, `.jpg`, `.txt`, `.pcap`, `.log`, `.eml`, `.msg`), 10 MB file size limit, sanitized filenames to eliminate directory traversal (`../`), and SHA-256 integrity hashing.
- **Audit Logging**: Structured audit entries stored in PostgreSQL for registrations, logins, status modifications, note additions, evidence uploads, and analyses.
