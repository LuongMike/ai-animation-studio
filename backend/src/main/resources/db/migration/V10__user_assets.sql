-- Slice 1C: per-user uploaded media assets (image/audio) backed by a storage adapter.
-- File bytes live outside PostgreSQL via StorageAdapter; only metadata is persisted.

CREATE TABLE asset (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    asset_type VARCHAR(20) NOT NULL,
    category VARCHAR(40) NOT NULL DEFAULT 'OTHER',
    storage_key VARCHAR(255) NOT NULL UNIQUE,
    content_type VARCHAR(100) NOT NULL,
    size_bytes BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_asset_user_created ON asset (user_id, created_at DESC);
CREATE INDEX idx_asset_user_category ON asset (user_id, category);
