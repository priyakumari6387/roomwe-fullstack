# System Architecture

RoomWe is a full-stack platform consisting of a React frontend, a Node.js REST API, a PostgreSQL database, a Redis caching layer, and a Python ML service. 

## High-Level Architecture Diagram

```mermaid
graph TD
    UI[React Frontend UI] --> API[Node.js + Express API]
    API --> DB[(PostgreSQL)]
    API --> Cache[(Redis/Valkey)]
    API <--> Socket[Socket.IO Server]
    API --> ML[Python FastAPI Service]
    ML --> SL[scikit-learn Model]
    SL --> PyTorch[Future: PyTorch Model]
```

## Component Overview

1. **Frontend (React + Vite + Tailwind)**: Handles user interaction, forms, profile management, match acceptance flows, and real-time chat interface.
2. **Backend (Node.js + Express)**: Serves RESTful APIs, manages business logic (rule-based matching, authentication), and coordinates database access.
3. **Database (PostgreSQL + Prisma)**: The single source of truth for all users, profiles, hostels, matches, and chat messages.
4. **Caching & Rate Limiting (Redis)**: Speeds up heavy read operations (recommendations, hostel listings) and strictly enforces API rate limits. Automatically falls back to PostgreSQL if unavailable.
5. **Real-time Engine (Socket.IO)**: Facilitates low-latency communication for active mutual matches, including typing indicators and read receipts.
6. **Machine Learning (Python FastAPI)**: Ranks match recommendations based on synthetic interaction data, smoothly defaulting to the rule-based engine upon failure.
7. **Deep Learning (Future Enhancement)**: Architectural hook prepared for advanced PyTorch embeddings once enough real interaction data is available.

## Status Flags
- **Implemented**: Node.js, Express, PostgreSQL, Prisma, Redis, Socket.IO, Authentication.
- **Baseline**: Python FastAPI ML Service (scikit-learn trained on synthetic data).
- **Future Enhancement**: PyTorch Deep Learning integration.
