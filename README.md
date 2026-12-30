# AI Animation Studio

Modular Monolith for an AI Animation Studio platform. Phase 0 delivers the technical
foundation; Slice 1A delivers Authentication, stateless JWT, and database-backed RBAC.

> Business features beyond identity/RBAC (assets, AI generation, marketplace, video
> editing) remain out of scope until later slices.

## Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js (App Router), React, TypeScript (strict), Tailwind CSS, shadcn/ui, Zustand |
| Backend | Java 21, Spring Boot 3.x, Spring Security, Spring Data JPA, Jakarta Validation, Actuator, Maven Wrapper |
| Data | PostgreSQL, Flyway, Redis (optional at startup) |
| Infrastructure | Docker, Docker Compose, Nginx foundation, GitHub Actions CI |

## Quick start (local, without Docker)

1. Copy `.env.example` to `.env` and fill in local PostgreSQL values plus a generated
   `JWT_SECRET` (>= 32 bytes; never commit `.env`).
2. Backend: `powershell -ExecutionPolicy Bypass -File scripts/run-backend-dev.ps1`
   - Loads the root `.env` into the process and runs `backend/mvnw.cmd spring-boot:run`
     (Spring Boot does not read `.env` automatically).
   - Default profile `dev`, port `${BACKEND_PORT:-8081}` (local `.env` sets `BACKEND_PORT=8081`).
   - Health: `GET http://localhost:8081/actuator/health`.
3. Frontend: `cd frontend && npm install && npm run dev -- -p 3031`
   - `http://localhost:3031`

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
- [Slice implementation roadmap](docs/plan/slice-roadmap.md)
- [Slice 1A detailed design: Auth, JWT & RBAC](docs/plan/slice-1a-auth-rbac.md)
- [ADRs](docs/decisions/ADR-001-modular-monolith.md)
- [ADR-004: Platform-Owned Pipeline, Strict BYOK](docs/decisions/ADR-004-platform-pipeline-strict-byok.md)

See [AGENTS.md](AGENTS.md) for agent instructions and skill discovery.
