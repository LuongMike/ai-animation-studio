package com.animationstudio.modules.authentication.domain;

import java.io.Serializable;
import java.util.Objects;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;

/**
 * Permission catalogue row granted to a role. Permissions are the union across
 * all roles assigned to a user; they are loaded from the database per request
 * so role changes take effect immediately.
 */
@Entity
@IdClass(RolePermission.RolePermissionId.class)
@Table(name = "role_permissions")
public class RolePermission {

    @Id
    @Column(name = "role", nullable = false, length = 20)
    private String role;

    @Id
    @Column(name = "permission", nullable = false, length = 80)
    private String permission;

    protected RolePermission() {
    }

    public RolePermission(String role, String permission) {
        this.role = role;
        this.permission = permission;
    }

    public String getRole() {
        return role;
    }

    public String getPermission() {
        return permission;
    }

    public static final class RolePermissionId implements Serializable {
        private String role;
        private String permission;

        public RolePermissionId() {
        }

        public RolePermissionId(String role, String permission) {
            this.role = role;
            this.permission = permission;
        }

        @Override
        public boolean equals(Object other) {
            if (this == other) {
                return true;
            }
            if (!(other instanceof RolePermissionId that)) {
                return false;
            }
            return Objects.equals(role, that.role) && Objects.equals(permission, that.permission);
        }

        @Override
        public int hashCode() {
            return Objects.hash(role, permission);
        }
    }
}
