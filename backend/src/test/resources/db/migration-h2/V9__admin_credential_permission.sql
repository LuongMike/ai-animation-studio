-- Slice 1B: allow administrators to manage their own BYOK credentials and
-- synchronise the role-permission catalogue used by the admin role editor (H2 test schema).
-- H2 in PostgreSQL mode uses MERGE INTO instead of ON CONFLICT.

MERGE INTO role_permissions (role, permission) KEY (role, permission) VALUES
    ('ADMIN', 'credential:manage');

MERGE INTO ref_role_permission (role_code, permission_code) KEY (role_code, permission_code)
SELECT rp.role, rp.permission FROM role_permissions rp;
