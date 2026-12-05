# Deployment Guide

The RoomWe platform is designed as a suite of decoupled micro-components that can be easily containerized and orchestrated.

## Local Development (Docker-Compose)
In a local development environment, we utilize a PostgreSQL container to ensure consistency.
1. Run the database: `docker-compose up -d postgres`
2. Run Redis: `docker-compose up -d redis`
3. Run Python ML Service: `cd ml-service && uvicorn main:app --host 127.0.0.1 --port 8000`
4. Run Node.js API: `npm run dev`

## Production Architecture (Recommendations)

### 1. Database (PostgreSQL)
- **Deployment**: Managed DB (e.g., AWS RDS, Supabase, Google Cloud SQL).
- **Scale**: Vertical scaling for I/O. Use connection pooling (PgBouncer) for massive concurrent Node.js hits.

### 2. Caching (Redis/Valkey)
- **Deployment**: Managed Redis (e.g., AWS ElastiCache, Upstash).
- **Scale**: Memory optimized. Eviction policy should be set to `allkeys-lru`.

### 3. Backend (Node.js API + Socket.IO)
- **Deployment**: Containerized via Docker.
- **Scale**: Horizontal scaling (Kubernetes/ECS). 
- **Sticky Sessions**: Because Socket.IO state relies on memory, when deploying multiple Node.js instances behind a Load Balancer, you **must** enable Sticky Sessions or integrate a Redis Adapter (`@socket.io/redis-adapter`) to synchronize socket rooms across containers.

### 4. ML Service (Python FastAPI)
- **Deployment**: Containerized independently.
- **Scale**: Scaled dynamically based on prediction volume. Can eventually be GPU-accelerated once PyTorch embeddings are introduced (Phase 18).

### 5. Frontend (React)
- **Deployment**: CDN / Edge Network (e.g., Vercel, AWS CloudFront, Netlify).
- **Scale**: Infinite edge caching for static assets.
