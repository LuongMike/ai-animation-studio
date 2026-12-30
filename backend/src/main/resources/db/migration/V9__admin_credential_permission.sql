-- Slice 1B: allow administrators to manage their own BYOK credentials and
-- synchronise the role-permission catalogue used by the admin role editor.

INSERT INTO role_permissions (role, permission)
VALUES ('ADMIN', 'credential:manage')
ON CONFLICT (role, permission) DO NOTHING;

INSERT INTO ref_role_permission (role_code, permission_code)
SELECT rp.role, rp.permission FROM role_permissions rp
ON CONFLICT (role_code, permission_code) DO NOTHING;
