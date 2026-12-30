package com.animationstudio.modules.authentication.dto;

import java.util.List;

public record UserPermissionsResponse(
        String userId,
        String email,
        String displayName,
        List<String> roles,
        List<String> permissions) {
}
