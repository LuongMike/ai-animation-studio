# Environment Setup

## Variables
See `.env.example` for the complete documented list.

| Group | Variables | Required in Phase 0 |
| --- | --- | --- |
| PostgreSQL | `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD` | Yes for running backend/Compose |
| Redis | `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`, `REDIS_REQUIRED` | No (`REDIS_REQUIRED=false`) |
| Backend | `SPRING_PROFILES_ACTIVE`, `BACKEND_PORT`, `CORS_ALLOWED_ORIGINS`, `SERVER_FORWARD_HEADERS_STRATEGY`, `SPRING_JPA_SHOW_SQL`, `ACTUATOR_HEALTH_DETAILS_ENABLED` | Defaults provided |
| Frontend | `NEXT_PUBLIC_API_BASE_URL`, `BACKEND_INTERNAL_URL`, `FRONTEND_PORT` | Defaults provided |
| Google AI (future) | `GOOGLE_AI_API_KEY`, `GOOGLE_AI_MODEL` | No |
| Cloudflare R2 (future) | `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_BASE_URL` | No |

## Database variable alignment
- `POSTGRES_*` configures the PostgreSQL container; `DB_*` configures the Spring Boot
  datasource. Keep `POSTGRES_PASSWORD` and `DB_PASSWORD` in sync in `.env` (as in
  `.env.example`), or omit `DB_*` so Compose derives them from `POSTGRES_*`.
- `compose.dev.yml` and `compose.prod.yml` both attach the repository-root `.env` via
  `env_file` and fall back between `DB_*` and `POSTGRES_*`. `DB_HOST` and `DB_PORT`
  are forced to the Compose service (`postgres:5432`) because the backend runs inside
  the Compose network.

## Reverse proxy headers
- `SERVER_FORWARD_HEADERS_STRATEGY` maps directly to Spring Boot's
  `server.forward-headers-strategy`. Direct local runs use `none`; production Compose
  sets `framework` so Spring's `ForwardedHeaderFilter` honors `X-Forwarded-For`,
  `X-Forwarded-Proto`, and `Host` from Nginx (`infrastructure/nginx/default.conf`).
- The former `TRUSTED_PROXIES` / `app.security.trusted-proxies` setting was unused in
  Java code and has been removed rather than left as dead configuration.

## Rules
- Copy `.env.example` to `.env` for local use; `.env` and `.env.*` (except `.env.example`) are gitignored.
- Spring Boot does NOT automatically load `.env`; pass variables via shell, IDE run config,
  or Compose `environment:`. `application.yml` maps them explicitly with `${VAR:default}`.
- `.env.dev` / `.env.prod` are intentionally not committed.
- Never place secrets in `NEXT_PUBLIC_*` variables; those are embedded in the browser bundle.
- Google AI and R2 placeholders are optional and not bound to any bean in Phase 0.
