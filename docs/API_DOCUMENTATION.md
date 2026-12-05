# API Documentation

The RoomWe backend exposes a robust REST API organized by domain, secured by JSON Web Tokens (JWT) and role-based middleware.

## Status Flags
- **Implemented**: Complete RoomWe REST API, Authentication, Rate Limiting.

## Global Middlewares
- **Authentication**: `authMiddleware.js` verifies the Bearer token.
- **Authorization**: Roles (`STUDENT`, `ADMIN`, `HOSTEL_OWNER`) restrict endpoints.
- **Rate Limiting**: Strictly applied via Redis. 
  - `Auth`: 10 req/min
  - `Match Requests`: 30 req/min
  - `Chat`: 120 req/min

## Core Endpoints (Sample)

### 1. Authentication
* `POST /api/auth/register` - Create user.
* `POST /api/auth/login` - Authenticate & retrieve JWT.
* `GET /api/auth/me` - Retrieve current user session.

### 2. Match Recommendations & Score
* `GET /api/matches/recommendations` - Computes the Rule-Based + ML score. Sorts descending. Returns Match & Mismatch reasons.
* `POST /api/matches/calculate` - Exact match score with a specific user.

### 3. Match Request Lifecycle (Phase 14)
* `POST /api/matches/request` - Send a match intent to a candidate.
* `GET /api/matches/requests/incoming` - View pending inbound requests (Masks contact info).
* `POST /api/matches/requests/:id/accept` - Mutual acceptance; unlocks chat.
* `POST /api/matches/requests/:id/reject` - Rejects candidate, removes from active flow.
* `GET /api/matches/mutual` - List of Active matches (Unmasks contact info).

### 4. Admin Analytics (Phase 16)
* `GET /api/analytics/overview` - Aggregates total students, hostels, requests.
* `GET /api/analytics/matching` - Acceptance/Rejection rates and average match scores.
* `GET /api/analytics/hostels` - Bed occupancies and location breakdown.

### 5. Chat & Communication (Phase 15)
* While Real-Time chat runs via Socket.IO events (`send_message`, `typing_start`), the APIs support fetching historical data:
* `GET /api/chat/conversations` - List authorized user conversations.
* `GET /api/chat/messages/:id` - Fetch paginated historical messages.
