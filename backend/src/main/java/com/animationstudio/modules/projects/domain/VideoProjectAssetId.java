package com.animationstudio.modules.projects.domain;

import java.io.Serializable;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/** Composite key for the project ↔ asset association table. */
@Embeddable
public class VideoProjectAssetId implements Serializable {

    @Column(name = "project_id", nullable = false)
    private UUID projectId;

    @Column(name = "asset_id", nullable = false)
    private UUID assetId;

    protected VideoProjectAssetId() {
    }

    public VideoProjectAssetId(UUID projectId, UUID assetId) {
        this.projectId = projectId;
        this.assetId = assetId;
    }

    public UUID getProjectId() {
        return projectId;
    }

    public UUID getAssetId() {
        return assetId;
    }

    @Override
    public boolean equals(Object other) {
        if (this == other) return true;
        if (!(other instanceof VideoProjectAssetId that)) return false;
        return projectId.equals(that.projectId) && assetId.equals(that.assetId);
    }

    @Override
    public int hashCode() {
        return 31 * projectId.hashCode() + assetId.hashCode();
    }
}
