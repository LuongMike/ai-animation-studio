# Slice 1A — Detailed Design: Authentication, JWT & RBAC

> Status: **Implemented** — authentication, JWT, RBAC, profile, admin user/permission/log
> management and DataInitializer are running end-to-end. Covers: **FR-G07–G09, FR-U01, FR-U02,
> FR-A03–A07** (10 FRs) plus the admin RBAC/audit extensions built on the same module.
> Explicitly out of scope for 1A: BYOK credentials (1B), asset upload (1C),
> provider/moderator/admin business workflows (5A–5G).

---

## 1. Goals & non-goals

**Goals**
- Register, login, logout, forgot-password/reset flow with hashed passwords.
- Stateless JWT authentication (access token + rotating refresh token).
- **RBAC** enforced server-side: 4 roles (`USER`, `PROVIDER`, `MODERATOR`, `ADMIN`)
  with permission-based authorization, not ad-hoc role checks in controllers.
- User profile and account settings (FR-U01, FR-U02); Admin user management
  (FR-A03–A07: list, detail, role change, suspend, reactivate).
- Keep `/actuator/health`, `/actuator/info`, `/api/v1/system/health` public.

**Non-goals**
- OAuth/social login, MFA, email sending infra (reset token returned/ logged in dev only
  or sent via a configurable mail adapter later), self-service Provider registration
  (5A), Admin user creation UI beyond FR-A03–A07.

---

## 2. RBAC model

### 2.1 Roles (aligned with the specification)
| Role | Description | Assigned by |
| --- | --- | --- |
| `USER` | Default on registration; video creation, assets, purchases | System (default) |
| `PROVIDER` | Everything `USER` + seller capabilities (activated in 5A) | Admin (FR-A05), later approval flow (5C) |
| `MODERATOR` | Moderation capabilities (5C/5D) | Admin (FR-A05) |
| `ADMIN` | Full platform administration | Bootstrap / Admin |

> Role hierarchy is **not** implicit. Each role is explicitly mapped to permissions
> in `RolePermissions` so a `PROVIDER` does not accidentally inherit `ADMIN`.

### 2.2 Permission catalogue (enum, seeded per role)
Format `<domain>:<action>`, checked via `@PreAuthorize("hasAuthority('...')")`
or `authorizeHttpRequests(...hasAuthority(...))` — **permission-based**, not role-string
comparisons scattered across code.

| Permission | USER | PROVIDER | MODERATOR | ADMIN | Used in |
| --- | :---: | :---: | :---: | :---: | --- |
| `profile:read`, `profile:write` | ✓ | ✓ | ✓ | ✓ | FR-U01/U02 |
| `credential:manage` | ✓ | ✓ | — | ✓ | 1B (FR-U03–U07); granted to ADMIN in V9 |
| `asset:read`, `asset:write` | ✓ | ✓ | ✓ | ✓ | 1C / 5A |
| `project:read`, `project:write` | ✓ | ✓ | — | — | 2A–3F |
| `marketplace:buy` | ✓ | ✓ | ✓ | ✓ | 4B |
| `marketplace:sell` | — | ✓ | — | — | 5A/5B |
| `moderation:read`, `moderation:write` | — | — | ✓ | ✓ | 5C/5D |
| `admin:users:read`, `admin:users:write`, `admin:roles:write` | — | — | — | ✓ | FR-A03–A07 |
| `admin:settings:write`, `admin:logs:read`, `admin:permissions:write` | — | — | — | ✓ | 5E, admin role editor |

### 2.3 Enforcement points
1. **Stateless filter chain**: `JwtAuthenticationFilter` validates access token,
   loads `UserDetails` (including permissions) from DB on each request — so
   **role change / suspension takes effect immediately** (no stale JWT privileges).
2. **Method security** (`@EnableMethodSecurity`) for service/controller authorization,
   backed by the permission enum.
3. **Deny by default**: `.anyRequest().denyAll()` remains the fallback; every new
   endpoint must be explicitly granted.
4. **Ownership checks** (controller/service layer): a `USER` may only read/write their
   own `userId` resources; `ADMIN` bypasses ownership via `admin:users:read/write`.
   RBAC grants *capability*, ownership enforces *tenant scope*.

### 2.4 Bootstrap admin
- On startup, if no user with `ADMIN` exists, create one from
  `ADMIN_BOOTSTRAP_EMAIL` + `ADMIN_BOOTSTRAP_PASSWORD_HASH` (or generate a random
  password printed **once** to logs when hash is absent; never commit a plaintext
  password). Guard with `ADMIN_BOOTSTRAP_ENABLED=true` in dev only; production requires
  explicit hash injection. **No hardcoded credentials.**

---

## 3. Data model (Flyway `V2__phase1a_identity_rbac.sql`)

Follow `docs/database/database-design.md`: UUID PK, `created_at`/`updated_at`
`TIMESTAMPTZ`, indexed FKs/filter columns, never edit `V1`.

```
users
  id UUID PK
  email VARCHAR(255) NOT NULL UNIQUE (lower-cased, indexed)
  password_hash VARCHAR(255) NOT NULL          -- BCrypt (strength 12)
  display_name VARCHAR(100) NOT NULL
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' -- ACTIVE | SUSPENDED
  locale VARCHAR(20) DEFAULT 'vi'
  created_at, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()

user_roles
  user_id UUID FK -> users(id) ON DELETE CASCADE
  role VARCHAR(20) NOT NULL                    -- USER | PROVIDER | MODERATOR | ADMIN
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  PK (user_id, role)
  -- supports multiple roles; permissions = union of role_permissions

role_permissions (catalogue; seeded by migration)
  role VARCHAR(20) NOT NULL
  permission VARCHAR(80) NOT NULL
  PK (role, permission)

refresh_tokens
  id UUID PK
  user_id UUID FK -> users(id) ON DELETE CASCADE
  token_hash VARCHAR(64) NOT NULL UNIQUE       -- SHA-256 of opaque token, never plaintext
  expires_at TIMESTAMPTZ NOT NULL
  revoked_at TIMESTAMPTZ NULL
  replaced_by UUID NULL                        -- rotation chain, reuse detection
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  INDEX (user_id), INDEX (expires_at)

password_reset_tokens
  id UUID PK
  user_id UUID FK -> users(id) ON DELETE CASCADE
  token_hash VARCHAR(64) NOT NULL UNIQUE
  expires_at TIMESTAMPTZ NOT NULL              -- 15 min
  used_at TIMESTAMPTZ NULL
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
```

**H2 test migration**: `src/test/resources/db/migration-h2/V2__phase1a_identity_rbac.sql`
(PostgreSQL-compatible syntax where possible; `TIMESTAMPTZ` → `TIMESTAMP WITH TIME ZONE`,
`gen_random_uuid()` supplied by Java on insert, avoiding DB-specific functions).
UUIDs are generated in Java (`UUID.randomUUID()`) so both PostgreSQL and H2 migrations stay identical.

**Design notes**
- `status = SUSPENDED` blocks login and invalidates active sessions (FR-A06/A07) even
  if an access token has not expired.
- Refresh token **rotation with reuse detection**: presenting a used token revokes the
  entire chain for that user.
- Email uniqueness enforced at DB level, normalized to lowercase + trimmed at input.
- No `users.password` plaintext anywhere; no secrets in `V2` seed data.

---

## 4. JWT & token design

| Token | Format | Lifetime | Storage (client) | Revocation |
| --- | --- | --- | --- | --- |
| Access | JWT signed HS256 (or RS256 if `JWT_PRIVATE_KEY_PEM` configured) | 15 min (`JWT_ACCESS_TTL_SECONDS`) | Memory (Zustand store, **not localStorage**) | Short TTL + DB user status check on each request |
| Refresh | Opaque 256-bit random token, SHA-256 hash stored in DB | 7 days (`JWT_REFRESH_TTL_SECONDS`) | `HttpOnly; Secure; SameSite=Lax` cookie (browser); no JS access | DB revoke / rotation / logout / user suspension |

**JWT claims**: `sub` = user UUID, `jti` = unique id, `iat`, `exp`, `iss` = `animation-studio`,
`typ=access`. **No permissions or roles in the JWT** (avoids stale privileges; DB lookup
per request is cheap and authoritative). This also simplifies FR-A05 role changes.

**New dependencies** (`backend/pom.xml`):
- `org.springframework.boot:spring-boot-starter-oauth2-resource-server` (JWT decoding/validation
  via `NimbusJwtDecoder`), or `io.jsonwebtoken:jjwt-api/impl/jackson` —
  **recommended: `spring-boot-starter-oauth2-resource-server`** (Spring-managed, fewer deps).
- `org.springframework.security:spring-security-crypto` already present via starter-security
  (`BCryptPasswordEncoder`).
- Frontend: no new runtime deps needed (fetch + cookie + Zustand).

**Env vars** (`.env.example`, `application.yml`, docs/environment-setup.md updated in same change):
| Variable | Default | Purpose |
| --- | --- | --- |
| `JWT_SECRET` | (required in prod; dev-only fallback generated) | HS256 signing key, >= 32 bytes, never committed |
| `JWT_ISSUER` | `animation-studio` | `iss` claim |
| `JWT_ACCESS_TTL_SECONDS` | `900` | Access token lifetime |
| `JWT_REFRESH_TTL_SECONDS` | `604800` | Refresh cookie lifetime |
| `COOKIE_SECURE` | `false` (dev) / `true` (prod) | Secure flag on refresh cookie |
| `ADMIN_BOOTSTRAP_ENABLED` | `true` (dev) / `false` (prod) | Enable bootstrap admin creation |
| `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD_HASH` | empty | Bootstrap admin credential, hash only |

> Rule check: no `NEXT_PUBLIC_*` secret; `JWT_SECRET` exists only on backend. `CORS_ALLOWED_ORIGINS`
> stays explicit, `allowCredentials(true)` for the refresh cookie.

---

## 5. API contract (`/api/v1/...`, RFC 7807 errors)

### Public
| Method | Path | Body | Response |
| --- | --- | --- | --- |
| POST | `/api/v1/auth/register` | `{email, password, displayName}` | `201 {userId, email, displayName, roles:["USER"]}` |
| POST | `/api/v1/auth/login` | `{email, password}` | `200 {accessToken, tokenType:"Bearer", expiresIn, user:{id,email,displayName,roles,permissions}}` + `Set-Cookie: refresh_token` |
| POST | `/api/v1/auth/refresh` | cookie only | `200 {accessToken, ...}` + rotated `Set-Cookie` |
| POST | `/api/v1/auth/logout` | cookie only | `204` (revokes refresh token) |
| POST | `/api/v1/auth/forgot-password` | `{email}` | `202` (always, no user enumeration) |
| POST | `/api/v1/auth/reset-password` | `{token, newPassword}` | `204` (invalidates all refresh tokens) |

### Authenticated (User)
| Method | Path | Permission | Description |
| --- | --- | --- | --- |
| GET | `/api/v1/users/me` | `profile:read` | Current profile + roles + permissions |
| PUT | `/api/v1/users/me` | `profile:write` | Update `displayName`, `locale` (FR-U01) |
| PUT | `/api/v1/users/me/password` | `profile:write` | Change password, revoke other sessions (FR-U02) |

### Admin (RBAC-gated)
| Method | Path | Permission | Description |
| --- | --- | --- | --- |
| GET | `/api/v1/admin/users` | `admin:users:read` | Paginated list, filter by status/role/email (FR-A03) |
| GET | `/api/v1/admin/users/{id}` | `admin:users:read` | User detail (FR-A04) |
| PUT | `/api/v1/admin/users/{id}/roles` | `admin:roles:write` | Replace roles from allowed set (FR-A05) |
| POST | `/api/v1/admin/users/{id}/suspend` | `admin:users:write` | `status=SUSPENDED`, revoke all refresh tokens (FR-A06) |
| POST | `/api/v1/admin/users/{id}/reactivate` | `admin:users:write` | `status=ACTIVE` (FR-A07) |

**Conventions**
- Validation: Jakarta Bean Validation on DTOs; weak password rejected (min 8 chars,
  stronger policy configurable), duplicate email → `409`, bad credentials → `401`
  generic message, forbidden → `403`, suspended → `403` with `ACCOUNT_SUSPENDED`.
- Errors: RFC 7807 Problem Detail (already Phase 0 convention).
- Rate limiting: in-memory per-IP+email sliding window on login/forgot-password
  (`AUTH_RATE_LIMIT_MAX_ATTEMPTS`, `AUTH_RATE_LIMIT_WINDOW_SECONDS`), returning `429 RATE_LIMITED`.

---

## 6. Frontend design (Next.js App Router)

| Route | Purpose | Guard |
| --- | --- | --- |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Auth forms (shadcn/ui) | Guest only (redirect if authenticated) |
| `/profile` | FR-U01/U02: profile + password change | Auth guard |
| `/admin/users` | FR-A03–A07: table, role editor, suspend/reactivate | `admin:users:read` / write |

**State & client**
- `frontend/src/stores/auth-store.ts` (Zustand): `accessToken`, `user`, `permissions`,
  `status`, `login()`, `logout()`, `refresh()` — **access token in memory only**.
- `frontend/src/services/api-client.ts`: add `Authorization: Bearer <token>` injection,
  `credentials: 'include'` for refresh cookie, automatic 401 → single refresh retry →
  replay original request; on refresh failure clear store and redirect `/login`.
- `frontend/src/lib/auth-guard.tsx` (client wrapper) + Next.js middleware for coarse
  route redirection (never trust middleware for authorization; backend is authoritative).
- `frontend/src/features/auth/` and `frontend/src/features/admin-users/`: feature folders
  per `docs/architecture/module-boundaries.md`.
- `useSystemHealth` on `/` stays intact; add link to `/login` / `/profile` in `app-header.tsx`.

---

## 7. Module layout (backend)

```
com.animationstudio.modules.authentication/
  web/       AuthController, AdminUserController
  service/   AuthService, JwtService, RefreshTokenService, BootstrapAdminService
  domain/    User, UserRole, Role, Permission, RefreshToken, PasswordResetToken
  repository/ UserRepository, RefreshTokenRepository, PasswordResetTokenRepository
  security/  JwtAuthenticationFilter, RolePermissions, AuthUserDetailsService,
             CurrentUser (argument resolver / helper)
  dto/       LoginRequest, RegisterRequest, ...
com.animationstudio.common.config/
  SecurityConfig  (updated: JWT filter, permission rules, deny-all fallback)
```

Keep `common` free of business logic; `SecurityConfig` only wires filters and URL rules.
Entity/Repository stay inside `modules.authentication` (no cross-module JPA imports).

---

## 8. Test plan (slice 1A DoD)

| Layer | Tests |
| --- | --- |
| Unit | Password encoder, permission mapping per role, JWT signing/expiry/issuer, token hashing |
| Integration (H2 + MockMvc) | Register → login → `/users/me`; invalid token 401; suspended user 403; RBAC matrix: USER denied `admin:*`, ADMIN allowed; refresh rotation + reuse detection; forgot/reset password; admin role change takes effect immediately on next request |
| Migration | `V2` applied on PostgreSQL 17 via `flyway:migrate` in CI; `mvnw clean verify` offline on H2 |
| Frontend | `npm run lint`, `npm run typecheck`, `npm run build`; manual browser flow login → profile → admin users (with bootstrap admin) |
| Validation | `powershell -ExecutionPolicy Bypass -File scripts/validate-project.ps1` green |

**Manual verification** (documented, not automated): bootstrap admin login, change a user's
role and confirm immediate effect, suspend/reactivate, password reset token flow (dev mode).

---

## 9. Risks & mitigations

| Risk | Mitigation |
| --- | --- |
| Token theft via XSS | Access token in memory only; refresh in `HttpOnly; SameSite=Lax` cookie; strict CSP later |
| Stale RBAC privileges after role change | No roles/permissions in JWT; DB lookup per request |
| BCrypt brute force | Rate limit on auth endpoints; BCrypt strength 12 |
| User enumeration on forgot-password | Always `202` with generic message; reset link/token only to existing email |
| Bootstrap admin secret | Hash-only env var, disabled by default in prod, never committed |
| Refresh token reuse / theft | Rotation + chain revocation on reuse; logout revokes all |
| CSRF on cookie-based refresh | `SameSite=Lax` + only `/api/v1/auth/refresh` accepts cookie; state-changing routes use `Authorization` header (no cookie auth) |

---

## 10. Slice boundaries (no scope creep)
- **In scope**: identity, JWT, RBAC, profile/settings, admin user management.
- **Deferred**: real SMTP email delivery (in dev, `AUTH_DEV_RESET_TOKEN=true` returns the reset token in the 202 response; in a later
  slice), Provider self-registration (5A), Moderator/Admin business consoles (5C–5G),
  BYOK credential vault (1B), assets (1C).
- If an implementation detail surfaces that belongs to a later slice, record it in the
  backlog and keep 1A closed at its exit criteria.
