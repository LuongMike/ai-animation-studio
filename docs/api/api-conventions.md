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

## Implemented in Phase 1

### Authentication & profile (Slice 1A)
| Method | Path | Permission | Description |
| --- | --- | --- | --- |
| POST | `/api/v1/auth/register`, `/login`, `/refresh`, `/logout`, `/forgot-password`, `/reset-password` | Public | JWT session lifecycle |
| GET, PUT | `/api/v1/users/me` | `profile:read` | Own profile |

### BYOK credentials (Slice 1B)
| Method | Path | Permission | Description |
| --- | --- | --- | --- |
| GET | `/api/v1/credentials`, `/capabilities`, `/{id}/models` | `credential:manage` | List profiles, capability catalogue, live model list |
| POST, PUT, DELETE | `/api/v1/credentials`, `/{id}` | `credential:manage` | Create/update/delete encrypted profiles |
| POST | `/api/v1/credentials/{id}/validate` | `credential:manage` | Live validation with the user's key |

### Asset library (Slice 1C)
| Method | Path | Permission | Description |
| --- | --- | --- | --- |
| GET | `/api/v1/assets` | `asset:read` | Page of own assets (`page`, `size`, `keyword`, `category`) |
| GET | `/api/v1/assets/categories` | `asset:read` | Category catalogue |
| GET | `/api/v1/assets/{id}/content` | `asset:read` | Authenticated image/audio preview (owner only) |
| POST | `/api/v1/assets` (`multipart/form-data`: `name`, `category`, `file`) | `asset:write` | Upload image/audio (max 10 MB) |
| PUT, DELETE | `/api/v1/assets/{id}` | `asset:write` | Rename/recategorise or delete own asset |

### Video projects (Slice 2A)
| Method | Path | Permission | Description |
| --- | --- | --- | --- |
| GET | `/api/v1/projects` | `project:read` | Page of own projects (`page`, `size`, `keyword`) |
| GET | `/api/v1/projects/aspect-ratios` | `project:read` | Supported aspect ratio catalogue |
| GET | `/api/v1/projects/{id}` | `project:read` | Project detail with attached asset references |
| POST | `/api/v1/projects` | `project:write` | Create project (`title`, `storyDescription`, `durationSeconds` ≥ 15, `aspectRatio`, `assetIds` 1–20) |
| PUT | `/api/v1/projects/{id}` | `project:write` | Update own project and attached asset list |
| DELETE | `/api/v1/projects/{id}` | `project:write` | Delete own project |

### Video projects (Slice 2A)
| Method | Path | Permission | Description |
| --- | --- | --- | --- |
| GET | `/api/v1/projects` | `project:read` | Page of own projects (`page`, `size`, `keyword`) |
| GET | `/api/v1/projects/aspect-ratios` | `project:read` | Supported aspect ratio catalogue |
| GET | `/api/v1/projects/{id}` | `project:read` | Project detail with attached asset references |
| POST | `/api/v1/projects` | `project:write` | Create project (`title`, `storyDescription`, `durationSeconds` ≥ 15, `aspectRatio`, `assetIds` 1–20) |
| PUT | `/api/v1/projects/{id}` | `project:write` | Update own project and attached asset list |
| DELETE | `/api/v1/projects/{id}` | `project:write` | Delete own project |
