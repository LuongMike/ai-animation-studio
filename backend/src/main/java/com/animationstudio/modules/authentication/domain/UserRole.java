package com.animationstudio.modules.authentication.domain;

import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;

/** Effective role assignment for a user. */
@Entity
@IdClass(UserRole.UserRoleId.class)
@Table(name = "user_roles")
public class UserRole {

    @Id
    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Id
    @Column(name = "role", nullable = false, length = 20)
    private String role;

    protected UserRole() {
    }

    public UserRole(UUID userId, String role) {
        this.userId = Objects.requireNonNull(userId);
        this.role = Objects.requireNonNull(role);
    }

    public UUID getUserId() {
        return userId;
    }

    public String getRole() {
        return role;
    }

    public static final class UserRoleId implements Serializable {
        private UUID userId;
        private String role;

        public UserRoleId() {
        }

        public UserRoleId(UUID userId, String role) {
            this.userId = userId;
            this.role = role;
        }

        @Override
        public boolean equals(Object other) {
            if (this == other) {
                return true;
            }
            if (!(other instanceof UserRoleId that)) {
                return false;
            }
            return Objects.equals(userId, that.userId) && Objects.equals(role, that.role);
        }

        @Override
        public int hashCode() {
            return Objects.hash(userId, role);
        }
    }
}
