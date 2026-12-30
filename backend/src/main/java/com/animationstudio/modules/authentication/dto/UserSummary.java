package com.animationstudio.modules.authentication.dto;

import java.util.List;
import java.util.UUID;

public record UserSummary(
        UUID id,
        String email,
        String displayName,
        String status,
        String locale,
        String createdAt,
        String phone,
        String jobTitle,
        String organization,
        String bio,
        String accountType,
        String studioName,
        String taxCode,
        String websiteUrl,
        String portfolioUrl,
        String serviceCategories,
        boolean providerAgreement,
        List<String> roles,
        List<String> permissions) {
}
