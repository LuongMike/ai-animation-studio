package com.animationstudio.modules.authentication.dto;

public record RegisterRequest(
        @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Email @jakarta.validation.constraints.Size(max = 255) String email,
        @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(min = 8, max = 128) String password,
        @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(min = 2, max = 100) String displayName,
        @jakarta.validation.constraints.Size(max = 30) String phone,
        @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(min = 2, max = 100) String jobTitle,
        @jakarta.validation.constraints.Size(max = 100) String organization,
        @jakarta.validation.constraints.Size(max = 300) String bio,
        @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 20) String locale,
        @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Pattern(regexp = "USER|PROVIDER") String accountType,
        @jakarta.validation.constraints.Size(max = 100) String studioName,
        @jakarta.validation.constraints.Size(max = 30) String taxCode,
        @jakarta.validation.constraints.Size(max = 255) String websiteUrl,
        @jakarta.validation.constraints.Size(max = 255) String portfolioUrl,
        @jakarta.validation.constraints.Size(max = 255) String serviceCategories,
        boolean providerAgreement) {
}
