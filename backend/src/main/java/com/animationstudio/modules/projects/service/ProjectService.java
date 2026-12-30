package com.animationstudio.modules.projects.service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

import com.animationstudio.modules.assets.domain.Asset;
import com.animationstudio.modules.assets.repository.AssetRepository;
import com.animationstudio.modules.authentication.service.AuditLogService;
import com.animationstudio.modules.projects.domain.VideoProject;
import com.animationstudio.modules.projects.domain.VideoProjectAsset;
import com.animationstudio.modules.projects.domain.VideoProjectAssetId;
import com.animationstudio.modules.projects.dto.ProjectDtos;
import com.animationstudio.modules.projects.dto.ProjectDtos.AspectRatioOption;
import com.animationstudio.modules.projects.dto.ProjectDtos.ProjectAssetRef;
import com.animationstudio.modules.projects.dto.ProjectDtos.ProjectRequest;
import com.animationstudio.modules.projects.dto.ProjectDtos.ProjectResponse;
import com.animationstudio.modules.projects.repository.VideoProjectAssetRepository;
import com.animationstudio.modules.projects.repository.VideoProjectRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.NOT_FOUND;

/** Creates and maintains video project inputs (FR-U13–U15) before AI pipeline stages. */
@Service
public class ProjectService {

    private final VideoProjectRepository repository;
    private final VideoProjectAssetRepository projectAssetRepository;
    private final AssetRepository assetRepository;
    private final AuditLogService auditLogService;

    public ProjectService(
            VideoProjectRepository repository,
            VideoProjectAssetRepository projectAssetRepository,
            AssetRepository assetRepository,
            AuditLogService auditLogService) {
        this.repository = repository;
        this.projectAssetRepository = projectAssetRepository;
        this.assetRepository = assetRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public ProjectResponse create(UUID userId, String actorEmail, ProjectRequest request) {
        validate(request);
        List<Asset> assets = ownAssets(userId, request.assetIds());
        Instant now = Instant.now();
        VideoProject project = new VideoProject(
                UUID.randomUUID(), userId, request.title().trim(), request.storyDescription().trim(),
                request.durationSeconds(), request.aspectRatio().trim(), "DRAFT", now, now);
        repository.save(project);
        projectAssetRepository.saveAll(associations(project.getId(), assets));
        audit(actorEmail, "PROJECT_CREATE", project.getId(),
                project.getDurationSeconds() + "s/" + project.getAspectRatio());
        return toResponse(project, assets);
    }

    @Transactional(readOnly = true)
    public Page<ProjectResponse> list(UUID userId, String keyword, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 50),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        String q = keyword == null ? "" : keyword.trim();
        Page<VideoProject> result = q.isEmpty()
                ? repository.findByUserId(userId, pageable)
                : repository.searchByUserId(userId, q, pageable);
        return result.map(project -> toResponse(project, attachedAssets(userId, project.getId())));
    }

    @Transactional(readOnly = true)
    public ProjectResponse get(UUID userId, UUID id) {
        VideoProject project = owned(userId, id);
        return toResponse(project, attachedAssets(userId, project.getId()));
    }

    @Transactional
    public ProjectResponse update(UUID userId, String actorEmail, UUID id, ProjectRequest request) {
        VideoProject project = owned(userId, id);
        validate(request);
        List<Asset> assets = ownAssets(userId, request.assetIds());
        project.update(request.title().trim(), request.storyDescription().trim(),
                request.durationSeconds(), request.aspectRatio().trim(), Instant.now());
        repository.save(project);
        projectAssetRepository.deleteByProjectId(project.getId());
        projectAssetRepository.saveAll(associations(project.getId(), assets));
        audit(actorEmail, "PROJECT_UPDATE", project.getId(),
                project.getDurationSeconds() + "s/" + project.getAspectRatio());
        return toResponse(project, assets);
    }

    @Transactional
    public void delete(UUID userId, String actorEmail, UUID id) {
        VideoProject project = owned(userId, id);
        repository.delete(project);
        audit(actorEmail, "PROJECT_DELETE", project.getId(), project.getTitle());
    }

    public List<AspectRatioOption> aspectRatios() {
        return List.of(
                new AspectRatioOption("16:9", "16:9 (Ngang)"),
                new AspectRatioOption("9:16", "9:16 (Dọc)"),
                new AspectRatioOption("1:1", "1:1 (Vuông)"),
                new AspectRatioOption("4:5", "4:5 (Dọc mạng xã hội)"),
                new AspectRatioOption("21:9", "21:9 (Điện ảnh)"));
    }

    private void validate(ProjectRequest request) {
        if (request.title() == null || request.title().isBlank() || request.title().trim().length() > 150) {
            throw new ResponseStatusException(BAD_REQUEST, "PROJECT_TITLE_REQUIRED");
        }
        if (request.storyDescription() == null || request.storyDescription().isBlank()
                || request.storyDescription().trim().length() > 4000) {
            throw new ResponseStatusException(BAD_REQUEST, "PROJECT_DESCRIPTION_REQUIRED");
        }
        if (request.durationSeconds() < ProjectDtos.MIN_DURATION_SECONDS
                || request.durationSeconds() > ProjectDtos.MAX_DURATION_SECONDS) {
            throw new ResponseStatusException(BAD_REQUEST, "PROJECT_DURATION_INVALID");
        }
        if (request.aspectRatio() == null
                || !request.aspectRatio().trim().matches(ProjectDtos.ASPECT_RATIO_PATTERN)) {
            throw new ResponseStatusException(BAD_REQUEST, "PROJECT_ASPECT_RATIO_INVALID");
        }
        if (request.assetIds() == null || request.assetIds().isEmpty()
                || request.assetIds().size() > ProjectDtos.MAX_ASSETS) {
            throw new ResponseStatusException(BAD_REQUEST, "PROJECT_ASSETS_REQUIRED");
        }
    }

    private List<Asset> ownAssets(UUID userId, List<UUID> ids) {
        Set<UUID> uniqueIds = new LinkedHashSet<>(ids);
        List<Asset> found = assetRepository.findAllById(uniqueIds);
        if (found.size() != uniqueIds.size() || found.stream().anyMatch(a -> !a.getUserId().equals(userId))) {
            throw new ResponseStatusException(BAD_REQUEST, "PROJECT_ASSET_INVALID");
        }
        return found;
    }

    private List<VideoProjectAsset> associations(UUID projectId, List<Asset> assets) {
        return assets.stream()
                .map(asset -> new VideoProjectAsset(new VideoProjectAssetId(projectId, asset.getId())))
                .toList();
    }

    private List<Asset> attachedAssets(UUID userId, UUID projectId) {
        List<UUID> assetIds = repository.findAssetIdsByProjectId(projectId);
        if (assetIds.isEmpty()) return List.of();
        return assetRepository.findAllById(assetIds).stream()
                .filter(asset -> asset.getUserId().equals(userId))
                .toList();
    }

    private VideoProject owned(UUID userId, UUID id) {
        VideoProject project = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "PROJECT_NOT_FOUND"));
        if (!project.getUserId().equals(userId)) {
            throw new ResponseStatusException(NOT_FOUND, "PROJECT_NOT_FOUND");
        }
        return project;
    }

    private ProjectResponse toResponse(VideoProject project, List<Asset> assets) {
        List<ProjectAssetRef> refs = new ArrayList<>();
        for (Asset asset : assets) {
            refs.add(new ProjectAssetRef(asset.getId(), asset.getName(), asset.getAssetType(),
                    "/api/v1/assets/" + asset.getId() + "/content"));
        }
        return new ProjectResponse(
                project.getId(), project.getTitle(), project.getStoryDescription(),
                project.getDurationSeconds(), project.getAspectRatio(), project.getStatus(),
                refs, project.getCreatedAt(), project.getUpdatedAt());
    }

    private void audit(String actorEmail, String action, UUID resourceId, String detail) {
        auditLogService.record(null, actorEmail, action, "PROJECT",
                resourceId == null ? null : resourceId.toString(), "SUCCESS", detail);
    }
}
