# Frontend Development

## Purpose
Guide Next.js App Router frontend work in `frontend/`.

## When to use
Any change to frontend code, dependencies, config, or styles.

## Architecture decisions
- Next.js App Router + React 19 + TypeScript strict.
- Tailwind CSS v4 with shadcn/ui (`new-york` style) and `cn()` utility.
- Zustand for client state.
- Server-side `next.config.ts` rewrites proxy `/api/*` and `/actuator/*` to `BACKEND_INTERNAL_URL`.

## Implementation conventions
- Import via `@/` alias.
- Keep secrets out of `NEXT_PUBLIC_*`; only browser-safe values allowed.
- Reusable layout in `src/components/layout/`; UI primitives in `src/components/ui/`.
- API client foundation in `src/services/api-client.ts`.

## Common mistakes
- Using `NEXT_PUBLIC_` for backend credentials or user BYOK keys.
- Using CommonJS exports in `.mjs` PostCSS/ESLint configs.
- Adding product features during Phase 0.

## Practical checklist
- [ ] `npm run lint`
- [ ] `npm run typecheck`
- [ ] `npm run build`
- [ ] Check `.env.example` contains only browser-safe `NEXT_PUBLIC_*` values.
