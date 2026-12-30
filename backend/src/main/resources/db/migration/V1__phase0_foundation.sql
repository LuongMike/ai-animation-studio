-- Phase 0 schema heartbeat.
-- Business tables are intentionally not created until Phase 1.
-- Flyway validates this migration runs cleanly against PostgreSQL.
CREATE TABLE IF NOT EXISTS schema_version_heartbeat (
    id SMALLINT PRIMARY KEY,
    initialized_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO schema_version_heartbeat (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;
