package com.animationstudio.modules.credentials.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

/** Encrypted per-user BYOK credential profile, scoped to one AI capability. */
@Entity
@Table(name = "credential_profile", indexes = {
        @Index(name = "idx_credential_profile_user", columnList = "user_id"),
        @Index(name = "idx_credential_profile_capability", columnList = "user_id, capability")
})
public class CredentialProfile {

    @Id
    @Column(name = "id", nullable = false)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "name", nullable = false, length = 100)
    private String name;

    @Column(name = "capability", nullable = false, length = 40)
    private String capability;

    @Column(name = "secret_ciphertext", nullable = false, columnDefinition = "TEXT")
    private String secretCiphertext;

    @Column(name = "secret_iv", nullable = false, length = 64)
    private String secretIv;

    @Column(name = "masked_secret", nullable = false, length = 120)
    private String maskedSecret;

    @Column(name = "gcp_project_id", length = 120)
    private String gcpProjectId;

    @Column(name = "gcp_region", length = 60)
    private String gcpRegion;

    @Column(name = "status", nullable = false, length = 20)
    private String status;

    @Column(name = "last_validated_at")
    private Instant lastValidatedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected CredentialProfile() {
    }

    public CredentialProfile(
            UUID id,
            UUID userId,
            String name,
            String capability,
            String secretCiphertext,
            String secretIv,
            String maskedSecret,
            String gcpProjectId,
            String gcpRegion,
            String status,
            Instant lastValidatedAt,
            Instant createdAt,
            Instant updatedAt) {
        this.id = id;
        this.userId = userId;
        this.name = name;
        this.capability = capability;
        this.secretCiphertext = secretCiphertext;
        this.secretIv = secretIv;
        this.maskedSecret = maskedSecret;
        this.gcpProjectId = gcpProjectId;
        this.gcpRegion = gcpRegion;
        this.status = status;
        this.lastValidatedAt = lastValidatedAt;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public UUID getId() {
        return id;
    }

    public UUID getUserId() {
        return userId;
    }

    public String getName() {
        return name;
    }

    public String getCapability() {
        return capability;
    }

    public String getSecretCiphertext() {
        return secretCiphertext;
    }

    public String getSecretIv() {
        return secretIv;
    }

    public String getMaskedSecret() {
        return maskedSecret;
    }

    public String getGcpProjectId() {
        return gcpProjectId;
    }

    public String getGcpRegion() {
        return gcpRegion;
    }

    public String getStatus() {
        return status;
    }

    public void markValidated(String status, Instant at) {
        this.status = status;
        this.lastValidatedAt = at;
        this.updatedAt = at;
    }

    public void rotateSecret(
            String secretCiphertext,
            String secretIv,
            String maskedSecret,
            String gcpProjectId,
            String gcpRegion,
            String name,
            Instant at) {
        this.secretCiphertext = secretCiphertext;
        this.secretIv = secretIv;
        this.maskedSecret = maskedSecret;
        this.gcpProjectId = gcpProjectId;
        this.gcpRegion = gcpRegion;
        this.name = name;
        this.status = "UNVERIFIED";
        this.lastValidatedAt = null;
        this.updatedAt = at;
    }

    public Instant getLastValidatedAt() {
        return lastValidatedAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
