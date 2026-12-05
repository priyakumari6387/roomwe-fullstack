# Real-Time Analytics (Phase 16)

RoomWe features a comprehensive Real-Time Analytics engine geared towards Admin dashboard monitoring.

## Status Flags
- **Implemented**: Analytics Controller, Event Tracking Service, Prisma Aggregation Queries.

## Architecture & Principles
1. **Source of Truth**: All analytics are aggregated directly from PostgreSQL.
2. **Performance Constraints**: To prevent Out Of Memory (OOM) issues, we avoid pulling massive arrays of records into Node.js. Instead, we heavily rely on Prisma's underlying SQL capabilities (`.count()`, `.groupBy()`, `._avg()`).
3. **Protection**: All `/api/analytics/*` endpoints enforce an `ADMIN` role check.

## Events Tracked (`AnalyticsEvent`)
Whenever critical application actions occur, they are asynchronously written to the `AnalyticsEvent` table:
- `USER_REGISTERED`, `USER_LOGIN`
- `HOSTEL_CREATED`, `HOSTEL_VIEWED`
- `MATCH_REQUEST_SENT`, `MATCH_REQUEST_ACCEPTED`, `MATCH_REQUEST_REJECTED`
- `MUTUAL_MATCH_CREATED`
- `CONVERSATION_CREATED`, `MESSAGE_SENT`

## Available Metrics

### System Overview (`/api/analytics/overview`)
- Aggregated counts of Students, Hostels, Rooms, and Total Available Beds.
- Aggregated lifecycle events for Match Requests.

### Matching Dashboard (`/api/analytics/matching`)
- Acceptance vs Rejection rates (calculated mathematically in the controller).
- Average Mutual Match Compatibility Score (via Prisma `_avg`).

### Hostel Breakdown (`/api/analytics/hostels`)
- Bed occupancy rates (Total Beds - Available Beds).
- Geographic distribution (Hostels mapped by City).
- Room type distribution (Single vs Double vs Triple).

### Chat Analytics (`/api/analytics/chat`)
- Volume of total messages.
- Volume of messages sent Today vs This Week.
