package com.animationstudio.modules.projects.domain;

import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Join entity linking a project to one of its owner's library assets. */
@Entity
@Table(name = "video_project_asset")
public class VideoProjectAsset {

    @EmbeddedId
    private VideoProjectAssetId id;

    protected VideoProjectAsset() {
    }

    public VideoProjectAsset(VideoProjectAssetId id) {
        this.id = id;
    }

    public VideoProjectAssetId getId() {
        return id;
    }
}
