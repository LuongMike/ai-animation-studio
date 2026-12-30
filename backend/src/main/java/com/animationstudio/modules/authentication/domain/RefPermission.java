package com.animationstudio.modules.authentication.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Reference description and display label for a single RBAC permission code. */
@Entity
@Table(name = "ref_permission")
public class RefPermission {

    @Id
    @Column(name = "code", nullable = false, length = 80)
    private String code;

    @Column(name = "description", nullable = false, length = 255)
    private String description;

    @Column(name = "display_name", length = 120)
    private String displayName;

    protected RefPermission() {
    }

    public RefPermission(String code, String description, String displayName) {
        this.code = code;
        this.description = description;
        this.displayName = displayName;
    }

    public String getCode() {
        return code;
    }

    public String getDescription() {
        return description;
    }

    public String getDisplayName() {
        return displayName;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setDisplayName(String displayName) {
        this.displayName = displayName;
    }
}