package com.animationstudio.modules.credentials.service;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import com.animationstudio.modules.authentication.service.AuditLogService;
import com.animationstudio.modules.credentials.domain.CredentialProfile;
import com.animationstudio.modules.credentials.dto.CredentialDtos.CapabilityResponse;
import com.animationstudio.modules.credentials.dto.CredentialDtos.CredentialRequest;
import com.animationstudio.modules.credentials.dto.CredentialDtos.CredentialResponse;
import com.animationstudio.modules.credentials.dto.CredentialDtos.ModelResponse;
import com.animationstudio.modules.credentials.dto.CredentialDtos.ValidationResponse;
import com.animationstudio.modules.credentials.repository.CredentialProfileRepository;
import com.animationstudio.modules.credentials.security.CredentialCipher;
import com.animationstudio.modules.credentials.security.GoogleAiByokClient;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.NOT_FOUND;

/** Manages capability-scoped encrypted BYOK profiles owned by the authenticated user. */
@Service
public class CredentialProfileService {

    private static final Set<String> CAPABILITIES = Set.of("AI_STUDIO_KEY", "GCP_VERTEX");

    private final CredentialProfileRepository repository;
    private final CredentialCipher cipher;
    private final GoogleAiByokClient googleClient;
    private final AuditLogService auditLogService;

    public CredentialProfileService(
            CredentialProfileRepository repository,
            CredentialCipher cipher,
            GoogleAiByokClient googleClient,
            AuditLogService auditLogService) {
        this.repository = repository;
        this.cipher = cipher;
        this.googleClient = googleClient;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<CredentialResponse> list(UUID userId) {
        return repository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CapabilityResponse> capabilities(UUID userId) {
        Set<String> configured = repository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(CredentialProfile::getCapability)
                .collect(java.util.stream.Collectors.toSet());
        return googleClient.capabilities(configured);
    }

    @Transactional
    public CredentialResponse create(UUID userId, String email, CredentialRequest request) {
        String capability = normalizeCapability(request.capability());
        String secret = requireSecret(request.secret());
        String projectId = trimToNull(request.gcpProjectId());
        String region = trimToNull(request.gcpRegion());
        requireVertexFieldsIfNeeded(capability, projectId, region);

        Instant now = Instant.now();
        CredentialCipher.EncryptedSecret encrypted = cipher.encrypt(secret);
        CredentialProfile profile = new CredentialProfile(
                UUID.randomUUID(), userId, request.name().trim(), capability,
                encrypted.ciphertext(), encrypted.iv(), CredentialCipher.mask(secret),
                projectId, region, "UNVERIFIED", null, now, now);
        repository.save(profile);
        audit(userId, email, "CREDENTIAL_CREATE", profile.getId(), capability);
        return toResponse(profile);
    }

    @Transactional
    public CredentialResponse update(UUID userId, String email, UUID id, CredentialRequest request) {
        CredentialProfile profile = owned(userId, id);
        String capability = normalizeCapability(request.capability());
        String projectId = trimToNull(request.gcpProjectId());
        String region = trimToNull(request.gcpRegion());
        requireVertexFieldsIfNeeded(capability, projectId, region);

        String secretCiphertext = profile.getSecretCiphertext();
        String secretIv = profile.getSecretIv();
        String maskedSecret = profile.getMaskedSecret();
        String secret = trimToNull(request.secret());
        if (secret != null) {
            CredentialCipher.EncryptedSecret encrypted = cipher.encrypt(secret);
            secretCiphertext = encrypted.ciphertext();
            secretIv = encrypted.iv();
            maskedSecret = CredentialCipher.mask(secret);
        }
        profile.rotateSecret(secretCiphertext, secretIv, maskedSecret,
                projectId, region, request.name().trim(), Instant.now());
        repository.save(profile);
        audit(userId, email, "CREDENTIAL_UPDATE", profile.getId(), capability);
        return toResponse(profile);
    }

    @Transactional
    public ValidationResponse validate(UUID userId, String email, UUID id) {
        CredentialProfile profile = owned(userId, id);
        String secret = cipher.decrypt(profile.getSecretCiphertext(), profile.getSecretIv());
        try {
            googleClient.validate(profile.getCapability(), secret,
                    profile.getGcpProjectId(), profile.getGcpRegion());
            profile.markValidated("VALID", Instant.now());
            repository.save(profile);
            audit(userId, email, "CREDENTIAL_VALIDATE", profile.getId(), "VALID");
            return new ValidationResponse(profile.getId(), profile.getCapability(), "VALID",
                    "Kết nối thành công");
        } catch (IllegalStateException ex) {
            profile.markValidated("INVALID", Instant.now());
            repository.save(profile);
            audit(userId, email, "CREDENTIAL_VALIDATE", profile.getId(), "INVALID");
            return new ValidationResponse(profile.getId(), profile.getCapability(), "INVALID",
                    "Không thể xác thực khóa với Google. Kiểm tra khóa, quyền và dự án.");
        }
    }

    @Transactional(readOnly = true)
    public List<ModelResponse> models(UUID userId, UUID id) {
        CredentialProfile profile = owned(userId, id);
        String secret = cipher.decrypt(profile.getSecretCiphertext(), profile.getSecretIv());
        return googleClient.models(profile.getCapability(), secret,
                profile.getGcpProjectId(), profile.getGcpRegion());
    }

    @Transactional
    public void delete(UUID userId, String email, UUID id) {
        CredentialProfile profile = owned(userId, id);
        repository.delete(profile);
        audit(userId, email, "CREDENTIAL_DELETE", profile.getId(), profile.getCapability());
    }

    /** Used by future pipeline slices; resolves the user's validated credential by capability. */
    @Transactional(readOnly = true)
    public String resolveSecretForJob(UUID userId, String capability, UUID credentialId) {
        CredentialProfile profile = owned(userId, credentialId);
        if (!profile.getCapability().equals(normalizeCapability(capability))
                || !"VALID".equals(profile.getStatus())) {
            throw new ResponseStatusException(BAD_REQUEST, "CREDENTIAL_NOT_USABLE");
        }
        return cipher.decrypt(profile.getSecretCiphertext(), profile.getSecretIv());
    }

    private CredentialProfile owned(UUID userId, UUID id) {
        CredentialProfile profile = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "CREDENTIAL_NOT_FOUND"));
        if (!profile.getUserId().equals(userId)) {
            throw new ResponseStatusException(NOT_FOUND, "CREDENTIAL_NOT_FOUND");
        }
        return profile;
    }

    private String normalizeCapability(String capability) {
        String normalized = capability == null ? "" : capability.trim().toUpperCase(java.util.Locale.ROOT);
        if (!CAPABILITIES.contains(normalized)) {
            throw new ResponseStatusException(BAD_REQUEST, "UNSUPPORTED_CAPABILITY");
        }
        return normalized;
    }

    private String requireSecret(String secret) {
        if (secret == null || secret.isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "SECRET_REQUIRED");
        }
        return secret.trim();
    }

    private void requireVertexFieldsIfNeeded(String capability, String projectId, String region) {
        if ("GCP_VERTEX".equals(capability) && (projectId == null || region == null)) {
            throw new ResponseStatusException(BAD_REQUEST, "VERTEX_FIELDS_REQUIRED");
        }
    }

    private CredentialResponse toResponse(CredentialProfile profile) {
        return new CredentialResponse(
                profile.getId(), profile.getName(), profile.getCapability(),
                profile.getMaskedSecret(), profile.getGcpProjectId(), profile.getGcpRegion(),
                profile.getStatus(), profile.getLastValidatedAt(), profile.getCreatedAt());
    }

    private void audit(UUID actorId, String actorEmail, String action, UUID resourceId, String detail) {
        auditLogService.record(actorId, actorEmail, action, "CREDENTIAL",
                resourceId == null ? null : resourceId.toString(), "SUCCESS", detail);
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
