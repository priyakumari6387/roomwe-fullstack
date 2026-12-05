# Redis / Valkey Implementation (Phase 19)

RoomWe uses Redis (or Valkey) primarily as an ephemeral performance optimization layer, shielding the database from redundant queries and malicious traffic.

## Status Flags
- **Implemented**: Caching service, Rate limiting, Graceful Fallback

## Core Principles
1. **Source of Truth**: PostgreSQL is the absolute source of truth. No permanent or critical data exists *only* in Redis.
2. **Graceful Degradation**: If the Redis server crashes or is unreachable, the application catches the connection error and degrades gracefully (falling back to direct DB queries) rather than crashing.

## Architecture

### 1. Caching (`cacheService.js`)
Heavy read operations are cached.
* **Match Recommendations**: Cached for 5 minutes (`roomwe:recommendations:{userId}:{page}:{limit}`).
* **Hostel Details**: Cached to prevent redundant lookups.
* **Analytics Overview**: Admin dashboard data cached for 1 minute to prevent dashboard hammering.

Cache invalidation occurs upon relevant database writes (e.g., updating a profile clears recommendations cache).

### 2. Rate Limiting (`rateLimitMiddleware.js`)
Endpoints are strictly protected against abuse via sliding windows in Redis:
- **Authentication**: 10 requests / minute
- **Match Requests**: 30 requests / minute
- **Chat Actions**: 120 requests / minute

If Redis is unreachable, the middleware logs a warning and allows the request through to prevent a total denial of service caused by the rate limiter itself.
