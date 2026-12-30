# AI Animation Studio — Agent Instructions

This repository is a **Modular Monolith** for an AI Animation Studio platform.
Phase 0 delivers the technical foundation only. Business features (authentication,
user management, asset management, AI generation, marketplace, video editing)
are explicitly out of scope until Phase 1+.

## Repository layout

| Path | Purpose |
| --- | --- |
| `backend/` | Spring Boot 3.x / Java 21 application (Maven Wrapper) |
| `frontend/` | Next.js App Router / TypeScript strict / Tailwind / shadcn/ui / Zustand |
| `infrastructure/` | Dockerfiles, Compose files, Nginx foundation |
| `docs/` | Architecture, API, database, deployment, ADRs, requirements |
| `scripts/` | PowerShell validation scripts |
| `skills/` | Project-specific skill documents |
| `.cursor/rules/` | Cursor rule files (`.mdc`) |
| `.cursor/agents/` | Agent responsibility documents (plain instructions, not native subagent registration) |
| `.github/workflows/` | CI workflows |

## How agents must identify and read skills

Cursor does **not** automatically discover arbitrary files under `skills/`.
Before starting any task, an agent MUST:

1. Read `skills/project-architecture/SKILL.md` for structural invariants.
2. Select additional skills by matching the task to the "When to use" sections of:
   - `skills/spring-boot-development/SKILL.md`
   - `skills/frontend-development/SKILL.md`
   - `skills/google-ai-integration/SKILL.md`
   - `skills/video-processing/SKILL.md`
   - `skills/database-migration/SKILL.md`
   - `skills/testing-and-quality/SKILL.md`
3. Read each selected `SKILL.md` in full with the file-read tool before writing code.
4. Read `.cursor/rules/global.mdc` and the rule file for the affected area
   (`backend.mdc`, `frontend.mdc`, `database.mdc`, `devops.mdc`, `testing.mdc`,
   `ai-integration.mdc`).
5. Check `docs/decisions/` before making architectural choices that an ADR already settles.

Do not claim files in `.cursor/agents/` are registered native Cursor subagents unless
the installed Cursor version actually supports that mechanism; treat them as
instructions for whatever agent is executing the task.

## Agent boundaries

- `.cursor/agents/backend-agent.md` — backend modules, Spring configuration, migrations.
- `.cursor/agents/frontend-agent.md` — Next.js app, UI components, API client.
- `.cursor/agents/ai-agent.md` — future Gemini/Veo integration design only.
- `.cursor/agents/devops-agent.md` — Docker, Compose, Nginx, CI, env wiring.
- `.cursor/agents/qa-agent.md` — validation scripts, tests, audit.

## Non-negotiable Phase 0 rules

- Never hardcode secrets; never commit `.env`, `.env.dev`, `.env.prod`, or real credentials.
- Never expose secrets via `NEXT_PUBLIC_*` variables.
- Explicitly map environment variables in Spring Boot (`${VAR:...}`).
- Hibernate `ddl-auto: validate`; `spring.jpa.open-in-view: false`.
- Redis and Google AI / Cloudflare R2 credentials are optional at startup.
- Use Maven Wrapper (`./mvnw` / `mvnw.cmd`), not a global Maven assumption.
- Modular monolith only: no microservices, no RabbitMQ in Phase 0.
- Documentation must describe only what exists.
