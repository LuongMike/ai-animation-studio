# Environment Setup

## Variables
See `.env.example` for the complete documented list.

| Group | Variables | Required in Phase 0 |
| --- | --- | --- |
| PostgreSQL | `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD` | Yes for running backend/Compose |
| Redis | `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`, `REDIS_REQUIRED` | No (`REDIS_REQUIRED=false`) |
| Backend | `SPRING_PROFILES_ACTIVE`, `BACKEND_PORT`, `CORS_ALLOWED_ORIGINS`, `SERVER_FORWARD_HEADERS_STRATEGY`, `SPRING_JPA_SHOW_SQL`, `ACTUATOR_HEALTH_DETAILS_ENABLED` | Defaults provided |
| Auth / JWT (Phase 1A) | `JWT_SECRET`, `JWT_ISSUER`, `JWT_ACCESS_TTL_SECONDS`, `JWT_REFRESH_TTL_SECONDS`, `COOKIE_SECURE`, `AUTH_RATE_LIMIT_MAX_ATTEMPTS`, `AUTH_RATE_LIMIT_WINDOW_SECONDS`, `AUTH_DEV_RESET_TOKEN`, `ADMIN_BOOTSTRAP_ENABLED`, `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD_HASH`, `DATA_INIT_*` | `JWT_SECRET` required for `prod`; bootstrap and dev reset token disabled in `prod` |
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
- Generate a unique `JWT_SECRET` (>= 32 bytes) per environment; never commit it. In `prod` the
  backend refuses to start without `JWT_SECRET`. Bootstrap admin requires a BCrypt
  `ADMIN_BOOTSTRAP_PASSWORD_HASH`, never a plaintext password.
- `AUTH_RATE_LIMIT_MAX_ATTEMPTS` / `AUTH_RATE_LIMIT_WINDOW_SECONDS` configure the in-memory
  sliding-window limiter on `/api/v1/auth/login` and `/api/v1/auth/forgot-password` (per IP + email).
- `AUTH_DEV_RESET_TOKEN=true` (dev only) returns the generated single-use password reset token
  in the `202` response so the forgot/reset-password flow can be tested without SMTP. Keep it
  `false` in production, where no reset token is ever returned to the client.
- Spring Boot does NOT automatically load `.env`; pass variables via shell, IDE run config,
  or Compose `environment:`. `application.yml` maps them explicitly with `${VAR:default}`.
- `.env.dev` / `.env.prod` are intentionally not committed.
- Never place secrets in `NEXT_PUBLIC_*` variables; those are embedded in the browser bundle.
- Google AI and R2 placeholders are optional and not bound to any bean in Phase 0.

## Gmail SMTP (password reset)
`MAIL_ENABLED=true` enables reset emails via `spring.mail.*` / `app.mail.*` (see `.env.example`). Use a 16-character Gmail App Password in `MAIL_PASSWORD`, never the Gmail account password. `MAIL_FROM` should match `MAIL_USERNAME`.

## BYOK credential encryption (Slice 1B)
`CREDENTIAL_ENCRYPTION_KEY` is a 32-byte Base64 AES-256-GCM key used to encrypt each user's Google AI / Vertex credential at rest. Generate locally (for example `openssl rand -base64 32`), keep it in the gitignored `.env`, and never commit or expose it to the browser.

## Local asset storage (Slice 1C)
`ASSET_LOCAL_ENABLED=true` (default) activates `LocalStorageAdapter`, storing uploaded
images/audio under `ASSET_LOCAL_DIR`. This path **must reside on drive `D:`** — the adapter
rejects any other drive at startup so nothing is ever written to `C:`. Default in
`.env.example`: `D:/LuongSolution/ai-animation-studio/backend/.data/assets` (gitignored).
Leave `R2_*` blank; they remain optional until an R2/S3-compatible account is available.
