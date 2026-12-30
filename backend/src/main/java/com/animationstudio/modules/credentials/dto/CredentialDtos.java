package com.animationstudio.modules.credentials.dto;

import java.time.Instant;
import java.util.UUID;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class CredentialDtos {

    private CredentialDtos() {
    }

    public record CredentialRequest(
            @NotBlank @Size(max = 100) String name,
            @NotBlank @Size(max = 40) String capability,
            @NotBlank @Size(max = 2000) String secret,
            @Size(max = 120) String gcpProjectId,
            @Size(max = 60) String gcpRegion) {
    }

    /** Never contains the raw secret — only a masked preview. */
    public record CredentialResponse(
            UUID id,
            String name,
            String capability,
            String maskedSecret,
            String gcpProjectId,
            String gcpRegion,
            String status,
            Instant lastValidatedAt,
            Instant createdAt) {
    }

    public record ValidationResponse(
            UUID id,
            String capability,
            String status,
            String message) {
    }

    public record CapabilityResponse(
            String code,
            String label,
            String description,
            boolean configured) {
    }

    public record ModelResponse(
            String id,
            String displayName,
            String capability) {
    }
}
