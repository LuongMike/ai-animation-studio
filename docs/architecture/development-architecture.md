# Development Architecture

## Local toolchain
- Java 21 (Temurin or compatible), Maven Wrapper (`backend/mvnw.cmd` / `backend/mvnw`)
- Node.js >= 20, npm
- Docker CLI + Compose plugin (daemon required only to run containers, not for `config` checks)

## Configuration sources
- Spring Boot reads `application.yml` plus profile-specific `application-{profile}.yml`
  (`dev`, `test`, `prod`), with explicit `${VAR:default}` mappings. It does NOT auto-load `.env`.
- `.env.example` documents variables; copy to `.env` for local tooling / Compose.
- Docker Compose passes environment variables explicitly to each service.

## Test strategy
- `application-test.yml` uses in-memory H2 in PostgreSQL compatibility mode with Flyway
  migrations in `src/test/resources/db/migration-h2` so `mvnw clean verify` runs offline.
- CI additionally runs `flyway:migrate` against a real PostgreSQL 17 service container
  using `db/migration` SQL.

## Validation
Run `powershell -ExecutionPolicy Bypass -File scripts/validate-project.ps1` to execute
environment, secret, backend, frontend, and Compose checks in order.
