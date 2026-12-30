-- Slice 1B: platform audit log and permission catalogue backing role-permission administration.

CREATE TABLE IF NOT EXISTS audit_log (
    id UUID PRIMARY KEY,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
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

INSERT INTO ref_permission (code, description)
VALUES ('admin:permissions:write', 'Grant or revoke permissions for roles')
ON CONFLICT (code) DO NOTHING;

INSERT INTO ref_role_permission (role_code, permission_code)
VALUES ('ADMIN', 'admin:permissions:write')
ON CONFLICT (role_code, permission_code) DO NOTHING;

INSERT INTO role_permissions (role, permission)
VALUES ('ADMIN', 'admin:permissions:write')
ON CONFLICT (role, permission) DO NOTHING;
