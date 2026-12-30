# Project Architecture

## Purpose
Define the structural invariants of the AI Animation Studio modular monolith so all agents make consistent choices.

## When to use
At the start of every task, before touching code or infrastructure.

## Architecture decisions
- One deployable Spring Boot application (`backend/`) containing all business modules.
- No microservices, no message broker in Phase 0.
- Frontend is a separate Next.js deployment talking to the backend over HTTP.
- PostgreSQL is the single source of truth; Redis is optional in Phase 0.
- Google AI (BYOK) and Cloudflare R2 are future integrations behind interfaces.

## Implementation conventions
- Backend packages: `com.animationstudio.{common,modules,infrastructure}`.
- Frontend `src/` folders: `app`, `components/{ui,layout,shared}`, `features`, `hooks`, `lib`, `services`, `stores`, `types`, `config`.
- See `docs/architecture/module-boundaries.md` for dependency rules.

## Common mistakes
- Starting a new service or introducing RabbitMQ prematurely.
- Putting business rules in `infrastructure/` or sharing JPA entities across modules.
- Allowing frontend secrets via `NEXT_PUBLIC_*`.

## Practical checklist
- [ ] Read `AGENTS.md` and area `.cursor/rules/*.mdc`.
- [ ] Check `docs/decisions/` for an existing ADR.
- [ ] Confirm changes stay within Phase 0 scope.
- [ ] Run relevant `scripts/validate-*.ps1` after edits.
