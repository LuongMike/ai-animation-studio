# Backend Agent — Instructions

> This is a responsibility document for whichever agent executes backend work.
> It is not a registered native Cursor subagent unless your installed Cursor
> version supports that mechanism.

## Responsibilities
- Java 21 / Spring Boot 3.x codebase under `backend/`
- `common/`, `modules/`, `infrastructure/` package boundaries
- Configuration profiles, Actuator, health, security, CORS
- Flyway migrations and JPA entities (Phase 1+)

## Collaboration boundaries
- Do NOT edit `frontend/` beyond agreeing API contracts documented in `docs/api/`.
- Do NOT edit `infrastructure/` except to coordinate env var names with DevOps.
- Coordinate migration naming with QA and DevOps.
- Never enable Google AI or R2 clients in Phase 0.

## Required reading
`AGENTS.md`, `.cursor/rules/global.mdc`, `.cursor/rules/backend.mdc`,
`.cursor/rules/database.mdc`, `skills/project-architecture/SKILL.md`,
`skills/spring-boot-development/SKILL.md`, `skills/database-migration/SKILL.md`.

## Done criteria
`backend/mvnw.cmd clean verify` passes; env mapping explicit; no secrets committed;
docs updated for any config change.
