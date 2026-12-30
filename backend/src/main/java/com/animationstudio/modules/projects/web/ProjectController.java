package com.animationstudio.modules.projects.web;

import java.util.List;
import java.util.UUID;

import com.animationstudio.modules.authentication.security.Rbac;
import com.animationstudio.modules.projects.dto.ProjectDtos.AspectRatioOption;
import com.animationstudio.modules.projects.dto.ProjectDtos.ProjectRequest;
import com.animationstudio.modules.projects.dto.ProjectDtos.ProjectResponse;
import com.animationstudio.modules.projects.service.ProjectService;

import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/projects")
@PreAuthorize("hasAuthority('" + Rbac.P_PROJECT_READ + "')")
public class ProjectController {

    private final ProjectService service;

    public ProjectController(ProjectService service) {
        this.service = service;
    }

    @GetMapping
    public Page<ProjectResponse> list(
            @AuthenticationPrincipal UserDetails principal,
            @RequestParam(defaultValue = "") String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return service.list(userId(principal), keyword, page, size);
    }

    @GetMapping("/aspect-ratios")
    public List<AspectRatioOption> aspectRatios() {
        return service.aspectRatios();
    }

    @GetMapping("/{id}")
    public ProjectResponse get(
            @AuthenticationPrincipal UserDetails principal,
            @PathVariable UUID id) {
        return service.get(userId(principal), id);
    }

    @PostMapping
    @PreAuthorize("hasAuthority('" + Rbac.P_PROJECT_WRITE + "')")
    public ResponseEntity<ProjectResponse> create(
            @AuthenticationPrincipal UserDetails principal,
            @Valid @RequestBody ProjectRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.create(userId(principal), principal.getUsername(), request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('" + Rbac.P_PROJECT_WRITE + "')")
    public ProjectResponse update(
            @AuthenticationPrincipal UserDetails principal,
            @PathVariable UUID id,
            @Valid @RequestBody ProjectRequest request) {
        return service.update(userId(principal), principal.getUsername(), id, request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('" + Rbac.P_PROJECT_WRITE + "')")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal UserDetails principal,
            @PathVariable UUID id) {
        service.delete(userId(principal), principal.getUsername(), id);
        return ResponseEntity.noContent().build();
    }

    private UUID userId(UserDetails principal) {
        return UUID.fromString(principal.getUsername());
    }
}
