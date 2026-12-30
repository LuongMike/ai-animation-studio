package com.animationstudio.modules.authentication.dto;

import java.util.List;

import jakarta.validation.constraints.NotBlank;

public record UpdateRolesRequest(List<@NotBlank String> roles) {
}
