package com.animationstudio.modules.authentication.security;

import java.util.List;
import java.util.Set;

/** Allowed roles and permissions for authorization checks (catalogue seeded in Flyway V2). */
public final class Rbac {

    public static final String ROLE_USER = "USER";
    public static final String ROLE_PROVIDER = "PROVIDER";
    public static final String ROLE_MODERATOR = "MODERATOR";
    public static final String ROLE_ADMIN = "ADMIN";

    public static final String P_PROFILE_READ = "profile:read";
    public static final String P_PROFILE_WRITE = "profile:write";
    public static final String P_CREDENTIAL_MANAGE = "credential:manage";
    public static final String P_ASSET_READ = "asset:read";
    public static final String P_ASSET_WRITE = "asset:write";
    public static final String P_PROJECT_READ = "project:read";
    public static final String P_PROJECT_WRITE = "project:write";
    public static final String P_ADMIN_USERS_READ = "admin:users:read";
    public static final String P_ADMIN_USERS_WRITE = "admin:users:write";
    public static final String P_ADMIN_ROLES_WRITE = "admin:roles:write";

    public static final Set<String> ASSIGNABLE_ROLES =
            Set.of(ROLE_USER, ROLE_PROVIDER, ROLE_MODERATOR, ROLE_ADMIN);

    private Rbac() {
    }

    public static boolean isValidRole(String role) {
        return ASSIGNABLE_ROLES.contains(role);
    }

    public static List<String> validateRoles(List<String> roles) {
        if (roles == null || roles.isEmpty()) {
            throw new IllegalArgumentException("At least one role is required");
        }
        for (String role : roles) {
            if (!isValidRole(role)) {
                throw new IllegalArgumentException("Unsupported role: " + role);
            }
        }
        return roles.stream().distinct().toList();
    }
}
