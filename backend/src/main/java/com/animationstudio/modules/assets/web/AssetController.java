package com.animationstudio.modules.assets.web;

import java.util.List;
import java.util.UUID;

import com.animationstudio.modules.assets.dto.AssetDtos.AssetResponse;
import com.animationstudio.modules.assets.dto.AssetDtos.AssetUpdateRequest;
import com.animationstudio.modules.assets.dto.AssetDtos.CategoryResponse;
import com.animationstudio.modules.assets.service.AssetService;
import com.animationstudio.modules.authentication.security.Rbac;

import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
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
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/assets")
@PreAuthorize("hasAuthority('" + Rbac.P_ASSET_READ + "')")
public class AssetController {

    private final AssetService service;

    public AssetController(AssetService service) {
        this.service = service;
    }

    @GetMapping
    public Page<AssetResponse> list(
            @AuthenticationPrincipal UserDetails principal,
            @RequestParam(defaultValue = "") String keyword,
            @RequestParam(defaultValue = "ALL") String category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return service.list(userId(principal), keyword, category, page, size);
    }

    @GetMapping("/categories")
    public List<CategoryResponse> categories(@AuthenticationPrincipal UserDetails principal) {
        return service.categories(userId(principal));
    }

    @GetMapping("/{id}/content")
    public ResponseEntity<byte[]> content(
            @AuthenticationPrincipal UserDetails principal,
            @PathVariable UUID id) {
        AssetService.AssetContent content = service.content(userId(principal), id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(content.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + safeFileName(content.fileName()) + "\"")
                .header(HttpHeaders.CACHE_CONTROL, "private, max-age=300")
                .body(content.bytes());
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAuthority('" + Rbac.P_ASSET_WRITE + "')")
    public ResponseEntity<AssetResponse> upload(
            @AuthenticationPrincipal UserDetails principal,
            @RequestParam("name") String name,
            @RequestParam(value = "category", defaultValue = "OTHER") String category,
            @RequestPart("file") MultipartFile file) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.upload(userId(principal), principal.getUsername(), name, category, file));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('" + Rbac.P_ASSET_WRITE + "')")
    public AssetResponse update(
            @AuthenticationPrincipal UserDetails principal,
            @PathVariable UUID id,
            @Valid @RequestBody AssetUpdateRequest request) {
        return service.updateMetadata(userId(principal), principal.getUsername(), id,
                request.name(), request.category());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('" + Rbac.P_ASSET_WRITE + "')")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal UserDetails principal,
            @PathVariable UUID id) {
        service.delete(userId(principal), principal.getUsername(), id);
        return ResponseEntity.noContent().build();
    }

    private UUID userId(UserDetails principal) {
        return UUID.fromString(principal.getUsername());
    }

    private String safeFileName(String name) {
        return name == null ? "asset" : name.replaceAll("[^A-Za-z0-9._-]", "_");
    }
}
