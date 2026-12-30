package com.animationstudio.modules.authentication.service;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import com.animationstudio.modules.authentication.domain.AuditLog;
import com.animationstudio.modules.authentication.domain.UserPermission;
import com.animationstudio.modules.authentication.domain.UserPermission.UserPermissionId;
import com.animationstudio.modules.authentication.repository.RefPermissionRepository;
import com.animationstudio.modules.authentication.repository.RolePermissionRepository;
import com.animationstudio.modules.authentication.repository.UserPermissionRepository;
import com.animationstudio.modules.authentication.repository.UserRoleRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Resolves effective permissions as (role grants ∪ user grants) \ user revocations. */
@Service
public class EffectivePermissionService {

    private final RolePermissionRepository rolePermissionRepository;
    private final UserRoleRepository userRoleRepository;
    private final UserPermissionRepository userPermissionRepository;
    private final RefPermissionRepository refPermissionRepository;

    public EffectivePermissionService(
            RolePermissionRepository rolePermissionRepository,
            UserRoleRepository userRoleRepository,
            UserPermissionRepository userPermissionRepository,
            RefPermissionRepository refPermissionRepository) {
        this.rolePermissionRepository = rolePermissionRepository;
        this.userRoleRepository = userRoleRepository;
        this.userPermissionRepository = userPermissionRepository;
        this.refPermissionRepository = refPermissionRepository;
    }

    @Transactional(readOnly = true)
    public List<String> resolve(UUID userId) {
        List<String> roles = userRoleRepository.findByUserId(userId).stream()
                .map(r -> r.getRole())
                .toList();
        return resolve(userId, roles);
    }

    @Transactional(readOnly = true)
    public List<String> resolve(UUID userId, List<String> roles) {
        Set<String> effective = new HashSet<>(rolePermissionRepository.findPermissionsByRoles(roles));
        for (UserPermission override : userPermissionRepository.findByUserId(userId)) {
            if (override.isGranted()) {
                effective.add(override.getPermission());
            } else {
                effective.remove(override.getPermission());
            }
        }
        return effective.stream().sorted().toList();
    }

    /** Validates the permission codes against the catalogue. */
    public void validatePermissions(List<String> permissions) {
        if (permissions == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "PERMISSIONS_REQUIRED");
        }
        Set<String> allowed = new HashSet<>(refPermissionRepository.findAllByOrderByCodeAsc().stream()
                .map(p -> p.getCode())
                .toList());
        for (String code : permissions) {
            if (!allowed.contains(code)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "UNSUPPORTED_PERMISSION");
            }
        }
    }

    /** Replaces the per-account overrides for one user and records an audit event. */
    @Transactional
    public List<String> replaceUserOverrides(
            UUID userId, List<String> requestedCodes, UUID actorId, String actorEmail, AuditLogService auditLogService) {
        validatePermissions(requestedCodes);
        List<String> roles = userRoleRepository.findByUserId(userId).stream()
                .map(r -> r.getRole())
                .toList();
        Set<String> fromRoles = new HashSet<>(rolePermissionRepository.findPermissionsByRoles(roles));
        Set<String> desired = new HashSet<>(requestedCodes);

        List<UserPermission> overrides = new ArrayList<>();
        for (String code : refPermissionRepository.findAllByOrderByCodeAsc().stream().map(p -> p.getCode()).toList()) {
            boolean roleGrants = fromRoles.contains(code);
            boolean userWants = desired.contains(code);
            if (userWants && !roleGrants) {
                overrides.add(new UserPermission(userId, code, true));
            } else if (!userWants && roleGrants) {
                overrides.add(new UserPermission(userId, code, false));
            }
        }
        userPermissionRepository.deleteByUserId(userId);
        userPermissionRepository.saveAll(overrides);

        auditLogService.record(
                actorId, actorEmail, "USER_PERMISSIONS_UPDATE", "USER", userId.toString(),
                AuditLog.OUTCOME_SUCCESS, "permissions=" + desired);
        return resolve(userId, roles);
    }
}