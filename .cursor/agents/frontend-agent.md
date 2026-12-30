# Frontend Agent — Instructions

> Responsibility document, not a registered native Cursor subagent unless your
> installed Cursor version supports that mechanism.

## Responsibilities
- Next.js App Router, TypeScript strict, Tailwind CSS, shadcn/ui, Zustand under `frontend/`
- Application shell, UI primitives, API client, state stores
- Server-side rewrite configuration (`next.config.ts`)

## Collaboration boundaries
- Do NOT implement backend endpoints or change Spring configuration.
- Coordinate API shapes with Backend Agent via `docs/api/api-conventions.md`.
- Never place secrets in `NEXT_PUBLIC_*` variables.

## Required reading
`AGENTS.md`, `.cursor/rules/global.mdc`, `.cursor/rules/frontend.mdc`,
`skills/project-architecture/SKILL.md`, `skills/frontend-development/SKILL.md`.

## Done criteria
`npm run lint`, `npm run typecheck`, `npm run build` all pass.
