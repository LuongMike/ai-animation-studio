# API Conventions

## Implemented in Phase 0
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/v1/system/health` | Public | Returns `{"status":"UP","service":"animation-studio-backend","phase":"0","timestamp":"<ISO-8601>"}` |
| GET | `/actuator/health` | Public | Spring Boot Actuator aggregate health |
| GET | `/actuator/info` | Public | Actuator info |

All other paths are denied (`403`) in Phase 0 until authentication is introduced.

## Conventions (Phase 1+)
- Prefix: `/api/v1/<resource>`
- JSON request/response; `Accept: application/json`
- Errors: RFC 7807 Problem Detail via Spring Boot defaults
- Validation: Jakarta Validation on request DTOs, returning HTTP 400
- Date/time: UTC ISO-8601 strings
- CORS origins configured via `CORS_ALLOWED_ORIGINS` (no wildcard with credentials)

## Frontend access
Browser requests use `/api/*` on the Next.js origin; `next.config.ts` rewrites them to
`BACKEND_INTERNAL_URL`, keeping backend host details and any secrets server-side.
