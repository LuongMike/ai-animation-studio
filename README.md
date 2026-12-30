# AI Animation Studio

Phase 0 — Project Foundation for a Modular Monolith AI Animation Studio platform.

> Phase 0 is strictly technical foundation. No business features are implemented yet.

## Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js (App Router), React, TypeScript (strict), Tailwind CSS, shadcn/ui, Zustand |
| Backend | Java 21, Spring Boot 3.x, Spring Security, Spring Data JPA, Jakarta Validation, Actuator, Maven Wrapper |
| Data | PostgreSQL, Flyway, Redis (optional at startup) |
| Infrastructure | Docker, Docker Compose, Nginx foundation, GitHub Actions CI |

## Quick start (local, without Docker)

1. Copy `.env.example` to `.env` and fill in local PostgreSQL values (never commit `.env`).
2. Backend: `cd backend && ./mvnw spring-boot:run` (Windows: `.\mvnw.cmd spring-boot:run`)
   - Default profile `dev`; override with `SPRING_PROFILES_ACTIVE`.
   - Spring Boot does not read `.env` automatically; export the `DB_*` variables in your shell.
   - Health: `GET http://localhost:8080/actuator/health`
3. Frontend: `cd frontend && npm install && npm run dev`
   - `http://localhost:3000`

## Quick start (Docker Compose)

Compose files live in `infrastructure/docker/`, so pass `--env-file .env` from the repository
root to load root `.env` for both interpolation and service environments (the Compose files
also attach `../../.env` via `env_file`):

```powershell
Copy-Item .env.example .env
# Edit .env and set POSTGRES_PASSWORD and DB_PASSWORD to the same local value.
docker compose --env-file .env -f infrastructure/docker/compose.dev.yml up --build
```

Production Compose (Nginx + internal-only database/Redis):

```powershell
docker compose --env-file .env -f infrastructure/docker/compose.prod.yml config --quiet
```

CI does not require secrets: `.github/workflows/ci.yml` uses an ephemeral CI-only PostgreSQL
password and validates both Compose files against `.env.example` with `--env-file`.

## Validation

```powershell
powershell -ExecutionPolicy Bypass -File scripts/validate-project.ps1
```

Individual scripts: `validate-environment.ps1`, `validate-backend.ps1`,
`validate-frontend.ps1`, `validate-docker.ps1`, `check-secrets.ps1`.
`validate-docker.ps1` reports static Compose/Dockerfile configuration checks and Docker
daemon availability separately.

## Documentation

- [Project overview](docs/requirements/project-overview.md)
- [System architecture](docs/architecture/system-architecture.md)
- [Module boundaries](docs/architecture/module-boundaries.md)
- [Development architecture](docs/architecture/development-architecture.md)
- [API conventions](docs/api/api-conventions.md)
- [Database design](docs/database/database-design.md)
- [Environment setup](docs/deployment/environment-setup.md)
- [Local development](docs/deployment/local-development.md)
- [ADRs](docs/decisions/ADR-001-modular-monolith.md)

See [AGENTS.md](AGENTS.md) for agent instructions and skill discovery.
