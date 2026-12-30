-- H2-compatible equivalent of db/migration/V5__data_init_catalog.sql.
-- H2 in PostgreSQL mode does not support ON CONFLICT; MERGE INTO is idempotent.

CREATE TABLE IF NOT EXISTS ref_account_type (
    code VARCHAR(20) PRIMARY KEY,
    description VARCHAR(255) NOT NULL
);
MERGE INTO ref_account_type (code, description) KEY (code) VALUES
    ('USER', 'Creator account using personal BYOK credentials'),
    ('PROVIDER', 'Studio account offering models, assets and services');

CREATE TABLE IF NOT EXISTS ref_user_status (
    code VARCHAR(20) PRIMARY KEY,
    description VARCHAR(255) NOT NULL
);
MERGE INTO ref_user_status (code, description) KEY (code) VALUES
    ('ACTIVE', 'Account can sign in'),
    ('SUSPENDED', 'Account sign-in and API access blocked');

CREATE TABLE IF NOT EXISTS ref_locale (
    code VARCHAR(10) PRIMARY KEY,
    display_name VARCHAR(100) NOT NULL
);
MERGE INTO ref_locale (code, display_name) KEY (code) VALUES
    ('vi', 'Tiếng Việt'),
    ('en', 'English'),
    ('ja', '日本語');

CREATE TABLE IF NOT EXISTS ref_role (
    code VARCHAR(20) PRIMARY KEY,
    description VARCHAR(255) NOT NULL
);
MERGE INTO ref_role (code, description) KEY (code) VALUES
    ('USER', 'Creator: projects, assets and personal credentials'),
    ('PROVIDER', 'Service provider: marketplace selling and creator capabilities'),
    ('MODERATOR', 'Content moderation and review'),
    ('ADMIN', 'Full platform administration');

CREATE TABLE IF NOT EXISTS ref_permission (
    code VARCHAR(80) PRIMARY KEY,
    description VARCHAR(255) NOT NULL
);
MERGE INTO ref_permission (code, description) KEY (code) VALUES
    ('profile:read', 'Read own profile'),
    ('profile:write', 'Update own profile'),
    ('credential:manage', 'Manage personal BYOK credentials'),
    ('asset:read', 'Read assets'),
    ('asset:write', 'Create and update assets'),
    ('project:read', 'Read projects'),
    ('project:write', 'Create and update projects'),
    ('marketplace:buy', 'Purchase marketplace items'),
    ('marketplace:sell', 'Publish and sell marketplace items'),
    ('moderation:read', 'Read moderation queue'),
    ('moderation:write', 'Take moderation actions'),
    ('admin:users:read', 'List and inspect users'),
    ('admin:users:write', 'Suspend and reactivate users'),
    ('admin:roles:write', 'Assign user roles'),
    ('admin:settings:write', 'Manage platform settings'),
    ('admin:logs:read', 'Read platform audit logs');

CREATE TABLE IF NOT EXISTS ref_role_permission (
    role_code VARCHAR(20) NOT NULL REFERENCES ref_role (code),
    permission_code VARCHAR(80) NOT NULL REFERENCES ref_permission (code),
    PRIMARY KEY (role_code, permission_code)
);
MERGE INTO ref_role_permission (role_code, permission_code) KEY (role_code, permission_code)
SELECT rp.role, rp.permission FROM role_permissions rp;

CREATE TABLE IF NOT EXISTS ref_provider_service_category (
    code VARCHAR(50) PRIMARY KEY,
    display_name VARCHAR(100) NOT NULL
);
MERGE INTO ref_provider_service_category (code, display_name) KEY (code) VALUES
    ('2D_ANIMATION', '2D Animation'),
    ('3D_ANIMATION', '3D Animation'),
    ('RIGGING', 'Rigging & Motion'),
    ('VOICE_OVER', 'Voice-over & Dubbing'),
    ('SOUND_DESIGN', 'Sound Design'),
    ('ASSET_PACK', 'Asset Packs'),
    ('MODEL_TRAINING', 'Custom Model Training');
