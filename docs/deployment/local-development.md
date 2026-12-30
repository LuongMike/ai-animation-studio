# Local Development

## Prerequisites
Java 21, Node.js >= 20, Docker CLI + Compose plugin, PostgreSQL (local or Compose).

## Option A - Docker Compose (dev)
```powershell
Copy-Item .env.example .env
# Edit .env and set POSTGRES_PASSWORD and DB_PASSWORD to the same local value
# (or remove DB_* to fall back to POSTGRES_*).
docker compose --env-file .env -f infrastructure/docker/compose.dev.yml up --build
```
- `--env-file .env` is required because the Compose files live in `infrastructure/docker/`:
  Compose otherwise looks for `.env` next to the Compose file, not in the repository root.
  Both Compose files also attach the root `.env` via `env_file` for container environments.
- Frontend: `http://localhost:3031` (Compose maps `${FRONTEND_PORT:-3031}:3000`)
- Backend: `http://localhost:8081` (Compose maps `${BACKEND_PORT:-8081}:8080`; inside the Compose network the backend listens on `8080`)
- PostgreSQL: `localhost:5433` (Compose maps `${POSTGRES_PORT:-5433}:5432`), Redis: `localhost:6379`
- Volumes: `postgres_dev_data`, `redis_dev_data`

## Option B - Run locally without Docker
1. Start PostgreSQL and create database/user matching `DB_*` in `.env`.
2. Export env vars in your shell (Spring does not read `.env` automatically), then:
   ```powershell
   cd backend
   .\mvnw.cmd spring-boot:run
   ```
3. In a second terminal:
   ```powershell
   cd frontend
   npm install
   npm run dev -- -p 3031
   ```
Backend tests need no external DB (H2 test profile); `mvnw.cmd clean verify` works offline.

## Validation
```powershell
powershell -ExecutionPolicy Bypass -File scripts/validate-project.ps1
```

## Production Compose check
```powershell
Copy-Item .env.example .env
# Edit .env: set POSTGRES_PASSWORD, DB_PASSWORD, and CORS_ALLOWED_ORIGINS for your deployment.
docker compose --env-file .env -f infrastructure/docker/compose.prod.yml config --quiet
```
Production Compose sets `SERVER_FORWARD_HEADERS_STRATEGY=framework` so Spring Boot handles the
`X-Forwarded-*` headers sent by Nginx, routes all traffic through Nginx on port 80, and keeps
PostgreSQL and Redis off published ports. Deployment itself is out of scope for Phase 0.
