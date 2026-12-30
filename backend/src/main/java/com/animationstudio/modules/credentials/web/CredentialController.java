package com.animationstudio.modules.credentials.web;

import java.util.List;
import java.util.UUID;

import com.animationstudio.modules.authentication.security.Rbac;
import com.animationstudio.modules.credentials.dto.CredentialDtos.CapabilityResponse;
import com.animationstudio.modules.credentials.dto.CredentialDtos.CredentialRequest;
import com.animationstudio.modules.credentials.dto.CredentialDtos.CredentialResponse;
import com.animationstudio.modules.credentials.dto.CredentialDtos.ModelResponse;
import com.animationstudio.modules.credentials.dto.CredentialDtos.ValidationResponse;
import com.animationstudio.modules.credentials.service.CredentialProfileService;

import jakarta.validation.Valid;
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
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/credentials")
@PreAuthorize("hasAuthority('" + Rbac.P_CREDENTIAL_MANAGE + "')")
public class CredentialController {

    private final CredentialProfileService service;

    public CredentialController(CredentialProfileService service) {
        this.service = service;
    }

    @GetMapping
    public List<CredentialResponse> list(@AuthenticationPrincipal UserDetails principal) {
        return service.list(userId(principal));
    }

    @GetMapping("/capabilities")
    public List<CapabilityResponse> capabilities(@AuthenticationPrincipal UserDetails principal) {
        return service.capabilities(userId(principal));
    }

    @PostMapping
    public ResponseEntity<CredentialResponse> create(
            @AuthenticationPrincipal UserDetails principal,
            @Valid @RequestBody CredentialRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.create(userId(principal), principal.getUsername(), request));
    }

    @PutMapping("/{id}")
    public CredentialResponse update(
            @AuthenticationPrincipal UserDetails principal,
            @PathVariable UUID id,
            @Valid @RequestBody CredentialRequest request) {
        return service.update(userId(principal), principal.getUsername(), id, request);
    }

    @PostMapping("/{id}/validate")
    public ValidationResponse validate(
            @AuthenticationPrincipal UserDetails principal,
            @PathVariable UUID id) {
        return service.validate(userId(principal), principal.getUsername(), id);
    }

    @GetMapping("/{id}/models")
    public List<ModelResponse> models(
            @AuthenticationPrincipal UserDetails principal,
            @PathVariable UUID id) {
        return service.models(userId(principal), id);
    }

    @DeleteMapping("/{id}")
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
