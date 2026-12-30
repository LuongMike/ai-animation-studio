package com.animationstudio.modules.assets.dto;

import java.time.Instant;
import java.util.UUID;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AssetDtos {

    private AssetDtos() {
    }

    public record AssetUploadRequest(
            @NotBlank @Size(max = 150) String name,
            @NotBlank @Size(max = 40) String category) {
    }

    public record AssetUpdateRequest(
            @NotBlank @Size(max = 150) String name,
            @NotBlank @Size(max = 40) String category) {
    }

    public record AssetResponse(
            UUID id,
            String name,
            String assetType,
            String category,
            String contentType,
            long sizeBytes,
            String previewUrl,
            Instant createdAt,
            Instant updatedAt) {
    }

    public record CategoryResponse(
            String code,
            String label) {
    }
}
