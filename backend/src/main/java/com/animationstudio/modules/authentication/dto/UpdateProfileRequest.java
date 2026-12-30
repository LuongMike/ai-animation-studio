package com.animationstudio.modules.authentication.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @NotBlank @Size(min = 2, max = 100) String displayName,
        @Size(max = 20) String locale,
        @Size(max = 30) String phone,
        @Size(min = 2, max = 100) String jobTitle,
        @Size(max = 100) String organization,
        @Size(max = 300) String bio) {
}
