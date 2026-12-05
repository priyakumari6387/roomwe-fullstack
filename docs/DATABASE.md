# Database Architecture

RoomWe utilizes **PostgreSQL** as the primary, authoritative relational database for the entire application, interfaced via **Prisma ORM**.

## Status Flags
- **Implemented**: PostgreSQL Schema, Prisma Client, Analytics Events, Hostels/Rooms.

## Primary Entities

### 1. User & Profiles
- **User**: The root authentication model storing credentials (`passwordHash` via bcrypt) and Role (`STUDENT`, `HOSTEL_OWNER`, `ADMIN`).
- **StudentProfile**: Demographic information (age, gender, college).
- **StudentPreference**: Critical matching constraints (budgetMin/Max, roomType, sleep/food).
- **Interests**: Global lookup table for hobbies. Connected via a join table `StudentInterest`.

### 2. Matching Ecosystem
- **MatchRequest**: Represents a directional intent (Sender -> Receiver). 
  - Status enum: `PENDING`, `ACCEPTED`, `REJECTED`.
- **Match**: Represents an active mutual agreement. Created atomically upon an `ACCEPTED` MatchRequest.
  - Generates a unique `compatibilityScore`.

### 3. Chat Ecosystem
- **Conversation**: Created 1:1 atomically alongside a successful `Match`. Only authorized mutual matches have access.
- **Message**: Persisted chat messages. Tracks `senderId` and `isRead` flags.

### 4. Hostels & Rooms
- **Hostel**: Root entity containing location (latitude/longitude), metadata, and owner reference.
- **Room**: Tied to a hostel. Tracks `roomType` (Single, Double), pricing, and real-time availability (`totalBeds` vs `availableBeds`).
- **Amenities**: Normalized lookup tables mapping facilities (Wi-Fi, AC) to Hostels via `HostelAmenity`.

### 5. Notifications & Analytics
- **Notification**: Stores actionable alerts for users (e.g. "New Match Request").
- **AnalyticsEvent**: The core of the Real-Time Analytics system. Records high-value events (`MATCH_REQUEST_SENT`, `MESSAGE_SENT`) for Admin dashboard aggregation.

## Data Integrity
- The schema extensively uses Prisma Relations, cascading deletes appropriately, and enforcing strict relational mapping to prevent orphaned rows. 
- Passwords are never stored in plaintext.
- PostgreSQL remains the absolute Source of Truth; Redis acts only as an ephemeral layer.
