# Testing and Quality

## Purpose
Ensure every Phase 0 deliverable is actually built and verified.

## When to use
Before reporting any task complete, and whenever validation scripts or CI change.

## Architecture decisions
- Fail fast: never silently skip failing tests or hide tool errors.
- Validation scripts stop on failure and propagate exit codes.
- Security scanners are reported as `NOT INSTALLED` when absent, never as passed.

## Implementation conventions
- Backend tests: `cd backend && ./mvnw.cmd clean verify`.
- Frontend: `npm run lint`, `npm run typecheck`, `npm run build`.
- Docker: `docker compose -f infrastructure/docker/compose.dev.yml config --quiet` and prod equivalent.
- Full suite: `powershell -ExecutionPolicy Bypass -File scripts/validate-project.ps1`.

## Common mistakes
- Reporting PASS for a check that never ran.
- Printing secret values in diagnostic output.
- Leaving broken imports or unformatted config.

## Practical checklist
- [ ] All real commands executed and exit codes checked.
- [ ] `check-secrets.ps1` run with no leaks.
- [ ] Known limitations documented honestly.
