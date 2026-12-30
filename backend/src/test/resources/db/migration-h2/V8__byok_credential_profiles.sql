-- Slice 1B: per-user capability-scoped BYOK credential profiles (H2 test schema).
-- Secret material is stored encrypted (AES-GCM) and never returned to clients.

CREATE TABLE credential_profile (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    capability VARCHAR(40) NOT NULL,
    secret_ciphertext VARCHAR(4000) NOT NULL,
    secret_iv VARCHAR(64) NOT NULL,
    masked_secret VARCHAR(120) NOT NULL,
    gcp_project_id VARCHAR(120),
    gcp_region VARCHAR(60),
    status VARCHAR(20) NOT NULL DEFAULT 'UNVERIFIED',
    last_validated_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_credential_profile_user ON credential_profile (user_id);
CREATE INDEX idx_credential_profile_capability ON credential_profile (user_id, capability);
