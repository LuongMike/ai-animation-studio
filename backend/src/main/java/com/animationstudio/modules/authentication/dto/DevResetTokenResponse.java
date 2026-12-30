package com.animationstudio.modules.authentication.dto;

/** Dev-only response carrying the generated reset token when no mail adapter is configured. */
public record DevResetTokenResponse(String email, String resetToken, long expiresInSeconds) {
}
