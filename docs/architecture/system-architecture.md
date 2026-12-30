# System Architecture

## Overview
Modular monolith (single deployable Spring Boot application) plus a separate Next.js frontend.

```
Browser
  │
  ├── HTTP :3031 ──▶ Next.js (frontend)
  │                     │ server-side rewrite (/api/*, /actuator/*)
  │                     │ BACKEND_INTERNAL_URL
  └── HTTP :8081 ──▶ Spring Boot backend (com.animationstudio)
                          ├── PostgreSQL (primary DB, Flyway) :5433
                          └── Redis (optional in Phase 0)

Production Compose only:
Browser :80 ─▶ Nginx ─▶ Next.js / Spring Boot ─▶ PostgreSQL + Redis (internal network)
```

## Backend layers
- `com.animationstudio.common` — application entry point, CORS/security config, health.
- `com.animationstudio.modules` — future business modules (Phase 1+).
- `com.animationstudio.infrastructure` — technical adapters (future R2, FFmpeg, AI clients).

## Runtime constants
- `spring.jpa.hibernate.ddl-auto: validate`
- `spring.jpa.open-in-view: false`
- `management.endpoints.web.exposure.include: health,info`
- `management.health.redis.enabled: ${REDIS_REQUIRED:false}`
- Public routes: `/actuator/health`, `/actuator/health/**`, `/actuator/info`, `/api/v1/system/health`

## Frontend
- App Router under `frontend/src/app`.
- Server-side rewrites in `frontend/next.config.ts` proxy browser API calls to `BACKEND_INTERNAL_URL`.
- `NEXT_PUBLIC_API_BASE_URL` is optional (empty uses same-origin rewrites).
