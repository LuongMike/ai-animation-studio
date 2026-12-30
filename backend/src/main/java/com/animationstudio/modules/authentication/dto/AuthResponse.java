package com.animationstudio.modules.authentication.dto;

import java.util.UUID;

public record AuthResponse(
        String accessToken,
        String tokenType,
        long expiresIn,
        UserSummary user) {
}
