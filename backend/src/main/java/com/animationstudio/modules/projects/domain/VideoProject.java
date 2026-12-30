package com.animationstudio.modules.projects.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

/** User-owned video project definition (FR-U13–U15). */
@Entity
@Table(name = "video_project", indexes = {
        @Index(name = "idx_video_project_user_created", columnList = "user_id, created_at DESC")
})
public class VideoProject {

    @Id
    @Column(name = "id", nullable = false)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "title", nullable = false, length = 150)
    private String title;

    @Column(name = "story_description", nullable = false, columnDefinition = "TEXT")
    private String storyDescription;

    @Column(name = "duration_seconds", nullable = false)
    private int durationSeconds;

    @Column(name = "aspect_ratio", nullable = false, length = 10)
    private String aspectRatio;

    @Column(name = "status", nullable = false, length = 30)
    private String status;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected VideoProject() {
    }

    public VideoProject(
            UUID id,
            UUID userId,
            String title,
            String storyDescription,
            int durationSeconds,
            String aspectRatio,
            String status,
            Instant createdAt,
            Instant updatedAt) {
        this.id = id;
        this.userId = userId;
        this.title = title;
        this.storyDescription = storyDescription;
        this.durationSeconds = durationSeconds;
        this.aspectRatio = aspectRatio;
        this.status = status;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public UUID getId() {
        return id;
    }

    public UUID getUserId() {
        return userId;
    }

    public String getTitle() {
        return title;
    }

    public String getStoryDescription() {
        return storyDescription;
    }

    public int getDurationSeconds() {
        return durationSeconds;
    }

    public String getAspectRatio() {
        return aspectRatio;
    }

    public String getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void update(String title, String storyDescription, int durationSeconds, String aspectRatio, Instant at) {
        this.title = title;
        this.storyDescription = storyDescription;
        this.durationSeconds = durationSeconds;
        this.aspectRatio = aspectRatio;
        this.updatedAt = at;
    }
}
