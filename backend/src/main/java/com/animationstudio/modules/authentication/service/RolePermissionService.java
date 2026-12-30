package com.animationstudio.modules.authentication.service;

import java.util.List;
import java.util.UUID;

import com.animationstudio.modules.authentication.domain.AuditLog;
import com.animationstudio.modules.authentication.domain.RefPermission;
import com.animationstudio.modules.authentication.domain.RolePermission;
import com.animationstudio.modules.authentication.domain.RolePermission.RolePermissionId;
import com.animationstudio.modules.authentication.dto.RolePermissionMatrix;
import com.animationstudio.modules.authentication.repository.RefPermissionRepository;
import com.animationstudio.modules.authentication.repository.RefRolePermissionRepository;
import com.animationstudio.modules.authentication.repository.RefUserRoleRepository;
import com.animationstudio.modules.authentication.security.Rbac;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Reads and updates the authoritative role → permission catalogue and permission definitions. */
@Service
public class RolePermissionService {

    public static final String ACTION_UPDATE_ROLE_PERMISSIONS = "ROLE_PERMISSIONS_UPDATE";
    public static final String ACTION_PERMISSION_CREATE = "PERMISSION_CREATE";
    public static final String ACTION_PERMISSION_UPDATE = "PERMISSION_UPDATE";
    public static final String ACTION_PERMISSION_DELETE = "PERMISSION_DELETE";

    private static final String PROTECTED_PERMISSION = "admin:permissions:write";

    private final RefRolePermissionRepository rolePermissionRepository;
    private final RefPermissionRepository refPermissionRepository;
    private final RefUserRoleRepository refUserRoleRepository;
    private final AuditLogService auditLogService;

    public RolePermissionService(
            RefRolePermissionRepository rolePermissionRepository,
            RefPermissionRepository refPermissionRepository,
            RefUserRoleRepository refUserRoleRepository,
            AuditLogService auditLogService) {
        this.rolePermissionRepository = rolePermissionRepository;
        this.refPermissionRepository = refPermissionRepository;
        this.refUserRoleRepository = refUserRoleRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public RolePermissionMatrix getMatrix() {
        List<String> roles = refUserRoleRepository.findDistinctRoles().stream()
                .sorted()
                .toList();
        return new RolePermissionMatrix(
                roles,
                refPermissionRepository.findAllByOrderByCodeAsc().stream()
                        .map(p -> new RolePermissionMatrix.PermissionEntry(
                                p.getCode(),
                                p.getDisplayName() == null || p.getDisplayName().isBlank()
                                        ? p.getCode() : p.getDisplayName(),
                                p.getDescription()))
                        .toList(),
                rolePermissionRepository.findAll().stream()
                        .map(g -> new RolePermissionMatrix.Assignment(g.getRole(), g.getPermission()))
                        .toList());
    }

    /** Replaces the permission set of one role; cannot revoke admin:permissions:write from ADMIN. */
    @Transactional
    public RolePermissionMatrix updateRolePermissions(
            String role, List<String> permissions, UUID actorId, String actorEmail) {
        validateRole(role);
        List<String> allowedCodes = refPermissionRepository.findAllByOrderByCodeAsc().stream()
                .map(RefPermission::getCode)
                .toList();
        List<String> normalized = permissions == null ? List.of() : permissions.stream().distinct().toList();
        for (String code : normalized) {
            if (!allowedCodes.contains(code)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "UNSUPPORTED_PERMISSION");
            }
        }
        if (Rbac.ROLE_ADMIN.equals(role) && !normalized.contains(PROTECTED_PERMISSION)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "CANNOT_REVOKE_PERMISSION_ADMIN");
        }
        List<String> existing = rolePermissionRepository.findByRole(role).stream()
                .map(RolePermission::getPermission)
                .toList();

        List<String> toRevoke = existing.stream().filter(p -> !normalized.contains(p)).toList();
        List<String> toGrant = normalized.stream().filter(p -> !existing.contains(p)).toList();
        for (String code : toRevoke) {
            rolePermissionRepository.deleteById(new RolePermissionId(role, code));
        }
        for (String code : toGrant) {
            rolePermissionRepository.save(new RolePermission(role, code));
        }

        auditLogService.record(
                actorId, actorEmail, ACTION_UPDATE_ROLE_PERMISSIONS,
                "ROLE", role, AuditLog.OUTCOME_SUCCESS,
                "granted=" + toGrant + ", revoked=" + toRevoke);

        return getMatrix();
    }

    @Transactional
    public RolePermissionMatrix createPermission(
            String code, String displayName, String description, UUID actorId, String actorEmail) {
        String normalizedCode = normalizeCode(code);
        if (refPermissionRepository.existsById(normalizedCode)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "PERMISSION_EXISTS");
        }
        refPermissionRepository.save(new RefPermission(
                normalizedCode,
                requireText(displayName, code),
                description == null || description.isBlank() ? requireText(displayName, code) : description.trim()));
        auditLogService.record(
                actorId, actorEmail, ACTION_PERMISSION_CREATE,
                "PERMISSION", normalizedCode, AuditLog.OUTCOME_SUCCESS, displayName);
        return getMatrix();
    }

    @Transactional
    public RolePermissionMatrix updatePermission(
            String code, String displayName, String description, UUID actorId, String actorEmail) {
        RefPermission permission = refPermissionRepository.findById(code)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "PERMISSION_NOT_FOUND"));
        if (PROTECTED_PERMISSION.equals(code)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "CANNOT_EDIT_PROTECTED_PERMISSION");
        }
        permission.setDisplayName(requireText(displayName, code));
        permission.setDescription(description == null || description.isBlank()
                ? permission.getDisplayName() : description.trim());
        refPermissionRepository.save(permission);
        auditLogService.record(
                actorId, actorEmail, ACTION_PERMISSION_UPDATE,
                "PERMISSION", code, AuditLog.OUTCOME_SUCCESS, permission.getDisplayName());
        return getMatrix();
    }

    @Transactional
    public RolePermissionMatrix deletePermission(
            String code, UUID actorId, String actorEmail) {
        if (PROTECTED_PERMISSION.equals(code)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "CANNOT_DELETE_PROTECTED_PERMISSION");
        }
        if (!refPermissionRepository.existsById(code)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "PERMISSION_NOT_FOUND");
        }
        rolePermissionRepository.deleteByPermission(code);
        refPermissionRepository.deleteById(code);
        auditLogService.record(
                actorId, actorEmail, ACTION_PERMISSION_DELETE,
                "PERMISSION", code, AuditLog.OUTCOME_SUCCESS, null);
        return getMatrix();
    }

    private void validateRole(String role) {
        if (!Rbac.isValidRole(role)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "UNSUPPORTED_ROLE");
        }
    }

    private static String normalizeCode(String code) {
        if (code == null || code.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "PERMISSION_CODE_REQUIRED");
        }
        String normalized = code.trim().toLowerCase(java.util.Locale.ROOT).replace(' ', '_');
        if (!normalized.matches("[a-z0-9_.:-]{3,80}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "INVALID_PERMISSION_CODE");
        }
        return normalized;
    }

    private static String requireText(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value.trim();
    }
}
