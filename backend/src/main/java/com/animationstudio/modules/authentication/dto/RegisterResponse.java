package com.animationstudio.modules.authentication.dto;

import java.util.List;
import java.util.UUID;

public record RegisterResponse(UUID id, String email, String displayName, List<String> roles) {
}
