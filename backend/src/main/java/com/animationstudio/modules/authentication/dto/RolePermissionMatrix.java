package com.animationstudio.modules.authentication.dto;

import java.util.List;

public record RolePermissionMatrix(
        List<String> roles,
        List<PermissionEntry> permissions,
        List<Assignment> assignments) {

    public record PermissionEntry(String code, String displayName, String description) {
    }

    public record Assignment(String role, String permission) {
    }
}
