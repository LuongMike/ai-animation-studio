# Module Boundaries

## Backend (Phase 0)
| Package | Responsibility | May depend on |
| --- | --- | --- |
| `com.animationstudio.common` | Cross-cutting config, health, shared web concerns | Spring Framework, other `common` subpackages |
| `com.animationstudio.modules` | Business capabilities (empty in Phase 0) | `common`, published interfaces of other modules, `infrastructure` interfaces |
| `com.animationstudio.infrastructure` | External adapters (DB config, future R2/FFmpeg/AI clients) | `common` |

## Rules (Phase 1+)
- Each module owns its controllers, services, domain model, and repositories inside its package.
- No cross-module JPA entity or repository imports; communicate via published application interfaces.
- External SDK types stay inside `infrastructure`.
- No circular module dependencies.

## Frontend
- `features/` groups feature-specific components and state; `components/` holds shared UI/layout.
- `services/` is the only place that performs HTTP requests; component code does not call `fetch` directly.
- `config/env.ts` reads only `NEXT_PUBLIC_*` browser-safe values.
