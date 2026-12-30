package com.animationstudio.modules.authentication.repository;

import java.util.List;

import com.animationstudio.modules.authentication.domain.RolePermission;
import com.animationstudio.modules.authentication.domain.UserRole;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RolePermissionRepository extends JpaRepository<RolePermission, String> {

    @Query("SELECT DISTINCT rp.permission FROM RolePermission rp WHERE rp.role IN :roles")
    List<String> findPermissionsByRoles(@Param("roles") List<String> roles);

    void deleteByPermission(String permission);
}
