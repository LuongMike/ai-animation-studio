# Database Design

## Phase 0 schema
Only a Flyway heartbeat table exists:

```sql
CREATE TABLE IF NOT EXISTS schema_version_heartbeat (
    id SMALLINT PRIMARY KEY,
    initialized_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

Migration: `backend/src/main/resources/db/migration/V1__phase0_foundation.sql`.
H2-equivalent test migration: `backend/src/test/resources/db/migration-h2/V1__phase0_foundation.sql`.

## Configuration
- Primary database: PostgreSQL 17 (Compose) / local PostgreSQL 18 tested.
- `spring.jpa.hibernate.ddl-auto: validate` — Hibernate never mutates schema.
- `spring.jpa.open-in-view: false` — no lazy loading tied to HTTP request lifecycle.
- Flyway `baseline-on-migrate: false`, `clean-disabled: true` in dev/prod.
- Connection pool: HikariCP, max size `${DB_POOL_MAX_SIZE:10}`.

## Conventions (Phase 1+)
- All schema changes are versioned `V<n>__<description>.sql` files; never edit applied migrations.
- Every table has a UUID or bigint primary key, `created_at` and `updated_at` TIMESTAMPTZ columns.
- Index foreign keys and fields used in filters/sorting.

## Phase 1 tables
- V8: `credential_profile` — encrypted per-user BYOK profiles (Slice 1B).
- V9: grants `credential:manage` to `ADMIN` in `role_permissions` and syncs `ref_role_permission`.
- V10: `asset` — per-user image/audio metadata (Slice 1C):
  `id`, `user_id`, `name`, `asset_type`, `category`, `storage_key` (unique),
  `content_type`, `size_bytes`, `created_at`, `updated_at`.
  Indexed on `(user_id, created_at DESC)` and `(user_id, category)`.
  Binary content is stored outside PostgreSQL via `StorageAdapter` (local dev fallback on drive `D:` only; R2/MinIO later).
