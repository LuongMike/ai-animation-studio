package com.animationstudio.modules.assets.service;

import java.io.IOException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

import com.animationstudio.infrastructure.storage.StorageAdapter;
import com.animationstudio.modules.assets.domain.Asset;
import com.animationstudio.modules.assets.dto.AssetDtos.AssetResponse;
import com.animationstudio.modules.assets.dto.AssetDtos.CategoryResponse;
import com.animationstudio.modules.assets.repository.AssetRepository;
import com.animationstudio.modules.authentication.service.AuditLogService;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.NOT_FOUND;

/** Uploads, organises and serves per-user image/audio assets through StorageAdapter. */
@Service
public class AssetService {

    public static final Set<String> CATEGORIES = Set.of("CHARACTER", "BACKGROUND", "PROP", "AUDIO", "OTHER");
    private static final long MAX_FILE_BYTES = 10L * 1024 * 1024;

    private final AssetRepository repository;
    private final StorageAdapter storage;
    private final AuditLogService auditLogService;

    public AssetService(
            AssetRepository repository,
            StorageAdapter storage,
            AuditLogService auditLogService) {
        this.repository = repository;
        this.storage = storage;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public AssetResponse upload(
            UUID userId,
            String actorEmail,
            String name,
            String category,
            MultipartFile file) {
        String normalizedName = requireName(name);
        String normalizedCategory = normalizeCategory(category);
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(BAD_REQUEST, "ASSET_FILE_REQUIRED");
        }
        if (file.getSize() > MAX_FILE_BYTES) {
            throw new ResponseStatusException(BAD_REQUEST, "ASSET_FILE_TOO_LARGE");
        }
        String contentType = normalizeContentType(file.getContentType(), file.getOriginalFilename());
        String assetType = contentType.startsWith("image/") ? "IMAGE" : "AUDIO";
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new ResponseStatusException(BAD_REQUEST, "ASSET_FILE_UNREADABLE");
        }
        if (bytes.length > MAX_FILE_BYTES) {
            throw new ResponseStatusException(BAD_REQUEST, "ASSET_FILE_TOO_LARGE");
        }
        UUID id = UUID.randomUUID();
        String extension = extensionFor(contentType);
        String storageKey = userId + "/" + id + extension;
        Instant now = Instant.now();
        Asset asset = new Asset(id, userId, normalizedName, assetType, normalizedCategory,
                storageKey, contentType, bytes.length, now, now);
        storage.store(storageKey, bytes);
        try {
            repository.save(asset);
        } catch (RuntimeException ex) {
            storage.delete(storageKey);
            throw ex;
        }
        audit(actorEmail, "ASSET_UPLOAD", asset.getId(), assetType + "/" + normalizedCategory);
        return toResponse(asset);
    }

    @Transactional(readOnly = true)
    public Page<AssetResponse> list(UUID userId, String keyword, String category, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 50),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        String q = keyword == null ? "" : keyword.trim();
        String cat = normalizeFilterCategory(category);
        Page<Asset> result;
        if (!q.isEmpty() && cat != null) {
            result = repository.searchByUserIdAndCategory(userId, cat, q, pageable);
        } else if (!q.isEmpty()) {
            result = repository.searchByUserId(userId, q, pageable);
        } else if (cat != null) {
            result = repository.findByUserIdAndCategory(userId, cat, pageable);
        } else {
            result = repository.findByUserId(userId, pageable);
        }
        return result.map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> categories(UUID userId) {
        List<CategoryResponse> result = new ArrayList<>();
        for (String code : CATEGORIES.stream().sorted().toList()) {
            result.add(new CategoryResponse(code,
                    code.equals("CHARACTER") ? "Nhân vật"
                            : code.equals("BACKGROUND") ? "Bối cảnh"
                            : code.equals("PROP") ? "Đạo cụ"
                            : code.equals("AUDIO") ? "Âm thanh"
                            : "Khác"));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public AssetContent content(UUID userId, UUID id) {
        Asset asset = owned(userId, id);
        return new AssetContent(storage.read(asset.getStorageKey()), asset.getContentType(), asset.getName());
    }

    @Transactional
    public AssetResponse updateMetadata(UUID userId, String actorEmail, UUID id, String name, String category) {
        Asset asset = owned(userId, id);
        String newName = requireName(name);
        String newCategory = normalizeCategory(category);
        asset.updateMetadata(newName, newCategory, Instant.now());
        repository.save(asset);
        audit(actorEmail, "ASSET_UPDATE", asset.getId(), newCategory);
        return toResponse(asset);
    }

    @Transactional
    public void delete(UUID userId, String actorEmail, UUID id) {
        Asset asset = owned(userId, id);
        repository.delete(asset);
        storage.delete(asset.getStorageKey());
        audit(actorEmail, "ASSET_DELETE", asset.getId(), asset.getAssetType());
    }

    private Asset owned(UUID userId, UUID id) {
        Asset asset = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "ASSET_NOT_FOUND"));
        if (!asset.getUserId().equals(userId)) {
            throw new ResponseStatusException(NOT_FOUND, "ASSET_NOT_FOUND");
        }
        return asset;
    }

    private String requireName(String name) {
        if (name == null || name.isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "ASSET_NAME_REQUIRED");
        }
        return name.trim();
    }

    private String normalizeCategory(String category) {
        String normalized = category == null || category.isBlank() ? "OTHER" : category.trim().toUpperCase(Locale.ROOT);
        if (!CATEGORIES.contains(normalized)) {
            throw new ResponseStatusException(BAD_REQUEST, "UNSUPPORTED_ASSET_CATEGORY");
        }
        return normalized;
    }

    private String normalizeFilterCategory(String category) {
        if (category == null || category.isBlank() || "ALL".equalsIgnoreCase(category.trim())) {
            return null;
        }
        return normalizeCategory(category);
    }

    private String normalizeContentType(String contentType, String fileName) {
        String normalized = contentType == null || contentType.isBlank()
                ? "" : contentType.toLowerCase(Locale.ROOT).trim();
        if (normalized.startsWith("image/") || normalized.startsWith("audio/")) {
            return normalized;
        }
        // Some browsers/tooling send application/octet-stream for valid media files.
        if (fileName != null) {
            String lower = fileName.toLowerCase(Locale.ROOT);
            if (lower.endsWith(".png")) return "image/png";
            if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
            if (lower.endsWith(".webp")) return "image/webp";
            if (lower.endsWith(".gif")) return "image/gif";
            if (lower.endsWith(".mp3")) return "audio/mpeg";
            if (lower.endsWith(".wav")) return "audio/wav";
            if (lower.endsWith(".ogg")) return "audio/ogg";
            if (lower.endsWith(".webm")) return "audio/webm";
        }
        throw new ResponseStatusException(BAD_REQUEST, "UNSUPPORTED_ASSET_CONTENT_TYPE");
    }

    private String extensionFor(String contentType) {
        return switch (contentType) {
            case "image/png" -> ".png";
            case "image/jpeg" -> ".jpg";
            case "image/webp" -> ".webp";
            case "image/gif" -> ".gif";
            case "audio/mpeg", "audio/mp3" -> ".mp3";
            case "audio/wav", "audio/x-wav" -> ".wav";
            case "audio/ogg" -> ".ogg";
            case "audio/webm" -> ".webm";
            default -> ".bin";
        };
    }

    private AssetResponse toResponse(Asset asset) {
        return new AssetResponse(
                asset.getId(), asset.getName(), asset.getAssetType(), asset.getCategory(),
                asset.getContentType(), asset.getSizeBytes(),
                "/api/v1/assets/" + asset.getId() + "/content",
                asset.getCreatedAt(), asset.getUpdatedAt());
    }

    private void audit(String actorEmail, String action, UUID resourceId, String detail) {
        auditLogService.record(null, actorEmail, action, "ASSET",
                resourceId == null ? null : resourceId.toString(), "SUCCESS", detail);
    }

    public record AssetContent(byte[] bytes, String contentType, String fileName) {
    }
}
