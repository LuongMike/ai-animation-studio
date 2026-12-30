package com.animationstudio.modules.authentication.domain;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;

/** Per-account permission override (granted or revoked on top of role grants). */
@Entity
@IdClass(UserPermission.UserPermissionId.class)
@Table(name = "user_permission")
public class UserPermission {

    @Id
    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Id
    @Column(name = "permission", nullable = false, length = 80)
    private String permission;

    @Column(name = "granted", nullable = false)
    private boolean granted;

    protected UserPermission() {
    }

    public UserPermission(UUID userId, String permission, boolean granted) {
        this.userId = userId;
        this.permission = permission;
        this.granted = granted;
    }

    public UUID getUserId() {
        return userId;
    }

    public String getPermission() {
        return permission;
    }

    public boolean isGranted() {
        return granted;
    }

    public static final class UserPermissionId implements java.io.Serializable {
        private UUID userId;
        private String permission;

        public UserPermissionId() {
        }

        public UserPermissionId(UUID userId, String permission) {
            this.userId = userId;
            this.permission = permission;
        }

        @Override
        public boolean equals(Object other) {
            if (this == other) return true;
            if (!(other instanceof UserPermissionId that)) return false;
            return java.util.Objects.equals(userId, that.userId)
                    && java.util.Objects.equals(permission, that.permission);
        }

        @Override
        public int hashCode() {
            return java.util.Objects.hash(userId, permission);
        }
    }
}