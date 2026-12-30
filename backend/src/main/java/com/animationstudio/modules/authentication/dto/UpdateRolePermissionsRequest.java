package com.animationstudio.modules.authentication.dto;

import java.util.List;

public record UpdateRolePermissionsRequest(List<String> permissions) {
}
