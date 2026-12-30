package com.animationstudio.modules.authentication.service;

import com.animationstudio.modules.authentication.dto.AuthResponse;

/** Authentication response plus the cookie-only raw refresh token (never serialized to JSON). */
public record AuthResult(AuthResponse response, String rawRefreshToken) {
}
