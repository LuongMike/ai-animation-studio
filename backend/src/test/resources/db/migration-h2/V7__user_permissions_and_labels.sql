-- H2-compatible variant of V7: per-account permission overrides and label catalogue.

CREATE TABLE IF NOT EXISTS user_permission (
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    permission VARCHAR(80) NOT NULL REFERENCES ref_permission (code),
    granted BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (user_id, permission)
);
CREATE INDEX IF NOT EXISTS idx_user_permission_user ON user_permission (user_id);

ALTER TABLE ref_permission ADD COLUMN IF NOT EXISTS display_name VARCHAR(120);
UPDATE ref_permission SET display_name = code WHERE display_name IS NULL;
