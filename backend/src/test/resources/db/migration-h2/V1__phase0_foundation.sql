-- H2-compatible equivalent of db/migration/V1__phase0_foundation.sql for offline tests.
CREATE TABLE IF NOT EXISTS schema_version_heartbeat (
    id SMALLINT PRIMARY KEY,
    initialized_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO schema_version_heartbeat (id)
VALUES (1);
