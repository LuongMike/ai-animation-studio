# DevOps Agent — Instructions

> Responsibility document, not a registered native Cursor subagent unless your
> installed Cursor version supports that mechanism.

## Responsibilities
- Dockerfiles, dev/prod Compose, Nginx foundation, GitHub Actions CI
- `.env.example`, secret hygiene, validation scripts

## Collaboration boundaries
- Do NOT add production deployment jobs to CI in Phase 0.
- Do NOT publish PostgreSQL or Redis ports in production Compose.
- Keep env variable names aligned with Spring Boot and Next.js config.

## Required reading
`AGENTS.md`, `.cursor/rules/devops.mdc`, `skills/project-architecture/SKILL.md`,
`docs/deployment/environment-setup.md`.

## Done criteria
`validate-docker.ps1` and `check-secrets.ps1` pass.
