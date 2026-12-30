# Database Migration

## Purpose
Guide PostgreSQL schema changes with Flyway.

## When to use
Adding or modifying database schema, entities, or `application*.yml` datasource config.

## Architecture decisions
- PostgreSQL is primary; Flyway owns schema history.
- Hibernate `ddl-auto: validate`; Hibernate never creates or alters tables.
- Versioned migrations live in `backend/src/main/resources/db/migration` as `V<n>__<description>.sql`.
- `application-test.yml` uses H2 in PostgreSQL mode with its own migration folder for offline tests; CI validates real PostgreSQL migrations.

## Implementation conventions
- One logical change per migration; make migrations idempotent where practical.
- Never edit an already-applied migration; add a new version instead.
- Use explicit env vars `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`.

## Common mistakes
- Switching `ddl-auto` to `update` or `create-drop`.
- Hand-editing `flyway_schema_history`.
- Committing local DB passwords.

## Practical checklist
- [ ] New `V<n>__*.sql` has a higher version than existing files.
- [ ] Migration tested against PostgreSQL.
- [ ] `./mvnw.cmd clean verify` passes.
