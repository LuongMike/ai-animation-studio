-- H2-compatible variant of V6: audit log and role-permission administration catalogue.
-- H2 in PostgreSQL mode does not support ON CONFLICT; MERGE INTO is idempotent.

CREATE TABLE IF NOT EXISTS audit_log (
    id UUID PRIMARY KEY,
    occurred_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actor_id UUID,
    actor_email VARCHAR(255),
    action VARCHAR(80) NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    resource_id VARCHAR(80),
    outcome VARCHAR(20) NOT NULL,
    detail VARCHAR(500)
);
CREATE INDEX IF NOT EXISTS idx_audit_log_occurred_at ON audit_log (occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_action ON audit_log (action);
CREATE INDEX IF NOT EXISTS idx_audit_log_outcome ON audit_log (outcome);

MERGE INTO ref_permission (code, description) KEY (code) VALUES
    ('admin:permissions:write', 'Grant or revoke permissions for roles');

MERGE INTO ref_role_permission (role_code, permission_code) KEY (role_code, permission_code) VALUES
    ('ADMIN', 'admin:permissions:write');

MERGE INTO role_permissions (role, permission) KEY (role, permission) VALUES
    ('ADMIN', 'admin:permissions:write');
