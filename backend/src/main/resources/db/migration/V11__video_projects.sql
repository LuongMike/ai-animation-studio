-- Slice 2A: user-owned video projects with attached library assets.
-- duration_seconds >= 15 and aspect_ratio from the supported catalogue are enforced
-- at the application layer; assets are referenced by id only (no cross-module entity joins).

CREATE TABLE video_project (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    story_description TEXT NOT NULL,
    duration_seconds INT NOT NULL DEFAULT 15,
    aspect_ratio VARCHAR(10) NOT NULL DEFAULT '16:9',
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_video_project_user_created ON video_project (user_id, created_at DESC);

CREATE TABLE video_project_asset (
    project_id UUID NOT NULL REFERENCES video_project (id) ON DELETE CASCADE,
    asset_id UUID NOT NULL REFERENCES asset (id) ON DELETE CASCADE,
    PRIMARY KEY (project_id, asset_id)
);
CREATE INDEX idx_video_project_asset_asset ON video_project_asset (asset_id);
