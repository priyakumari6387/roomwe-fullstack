# RoomWe – Full-Stack (Frontend + Backend)

Student roommate matching + hostel/PG finder.

```
roomwe-fullstack/
├─ frontend/    React 19 + Vite + Tailwind        → http://localhost:5173
├─ backend/     Express 5 + Prisma + PostgreSQL    → http://localhost:5000  (REST + Socket.IO)
├─ ml-service/  (optional) FastAPI scoring service → http://localhost:8000
├─ docs/        Architecture / API / DB docs
└─ docker-compose.yml   (optional) PostgreSQL + Redis
```

## Requirements
* Node.js 20+ (22 recommended)
* PostgreSQL 14+ — **or** Docker (use the included `docker-compose.yml`)
* Redis and the ML service are **optional**; the app runs fine without them.

## Quick start

### 1. Database
Easiest (Docker):
```bash
docker compose up -d
```
Without Docker, create a database yourself and put its URL in `backend/.env`:
```sql
CREATE USER admin WITH PASSWORD 'root';
CREATE DATABASE roomwe OWNER admin;
```
(`backend/.env` already contains `postgresql://admin:root@localhost:5432/roomwe`.)

### 2. Install, create tables, add demo data (one command)
```bash
npm run setup
```
This runs: install of root + backend + frontend → `prisma db push` → seed.

### 3. Run everything
```bash
npm run dev
```
Open **http://localhost:5173** and log in with:

| Account              | Password      | Role                          |
|----------------------|---------------|-------------------------------|
| `priya@roomwe.com`   | `password123` | Student (Female, Delhi)       |
| `student@roomwe.com` | `password123` | Student (Male, Delhi)         |
| `owner@roomwe.com`   | `password123` | Hostel owner (API only)       |
| `admin@roomwe.com`   | `password123` | Admin (API only)              |

You can also click **Sign Up** to create a new student. New users must fill their
profile + room preferences (Profile page) before roommate recommendations appear.

### Run parts separately
```bash
npm run dev:backend      # API on :5000
npm run dev:frontend     # UI on :5173 (proxies /api, /uploads, /socket.io to :5000)
```

### Production-style
```bash
npm run build            # builds frontend/dist
npm start                # starts backend
```
Serve `frontend/dist` with any static host and set `VITE_API_URL=https://your-api/api`
(and `VITE_SOCKET_URL`, `VITE_FILE_URL`) at build time.

## What is connected
| UI page            | Backend API                                              |
|--------------------|----------------------------------------------------------|
| Login / Sign Up    | `POST /api/auth/login`, `/register`, `GET /auth/me`      |
| Profile            | `GET/PUT /api/students/me`, `/me/preferences`, `/me/photo` |
| Find Roommates     | `GET /api/matches/recommendations`, `POST /matches/request` |
| My Matches         | `GET /api/matches/requests`, accept/reject, `/matches/mutual` |
| Chat               | `/api/chat/*` + Socket.IO (`new_message`, typing)        |
| Hostels / Details  | `GET /api/hostels`, `/api/hostels/:id`                   |
| Notifications      | `GET /api/notifications`, mark read                      |

Notes
* "Request a Visit" on hostel details is UI-only (no backend endpoint exists yet).
* The landing-page "Compatible Roommates" cards are static samples; real matches appear after login.
* Hostel-owner/admin accounts are API-only (use Postman / curl).

## Optional: ML scoring service
```bash
cd ml-service
python -m venv venv && venv\Scripts\activate      # Windows  (Linux/Mac: source venv/bin/activate)
pip install -r requirements.txt
uvicorn main:app --port 8000
```
The backend calls it automatically and falls back to rule-based scoring if it is off.

## Troubleshooting
* **`Can't reach database server`** → start PostgreSQL / `docker compose up -d`, check `backend/.env`.
* **Port 5000 busy (macOS AirPlay)** → change `PORT` in `backend/.env` and `VITE_BACKEND_URL` (frontend/.env).
* **Roommates list says "Complete your profile"** → fill Profile + Room Preferences once.
* **Tests** → `npm test` (needs the database).
