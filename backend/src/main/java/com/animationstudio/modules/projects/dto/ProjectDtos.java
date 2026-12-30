package com.animationstudio.modules.projects.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class ProjectDtos {

    public static final int MIN_DURATION_SECONDS = 15;
    public static final int MAX_DURATION_SECONDS = 300;
    public static final int MAX_ASSETS = 20;
    public static final String ASPECT_RATIO_PATTERN = "^(16:9|9:16|1:1|4:5|21:9)$";

    private ProjectDtos() {
    }

    public record ProjectRequest(
            @NotBlank @Size(max = 150) String title,
            @NotBlank @Size(max = 4000) String storyDescription,
            @Min(MIN_DURATION_SECONDS) int durationSeconds,
            @NotBlank @Pattern(regexp = ASPECT_RATIO_PATTERN) String aspectRatio,
            @NotEmpty @Size(max = MAX_ASSETS) List<UUID> assetIds) {
    }

    public record ProjectAssetRef(
            UUID id,
            String name,
            String assetType,
            String previewUrl) {
    }

    public record ProjectResponse(
            UUID id,
            String title,
            String storyDescription,
            int durationSeconds,
            String aspectRatio,
            String status,
            List<ProjectAssetRef> assets,
            Instant createdAt,
            Instant updatedAt) {
    }

    public record AspectRatioOption(
            String code,
            String label) {
    }
}
