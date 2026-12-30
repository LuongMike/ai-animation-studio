package com.animationstudio.modules.authentication.repository;

import java.util.List;

import com.animationstudio.modules.authentication.domain.RolePermission;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface RefRolePermissionRepository extends JpaRepository<RolePermission, RolePermission.RolePermissionId> {

    @Query("SELECT DISTINCT rp.role FROM RolePermission rp ORDER BY rp.role")
    List<String> findAllRoles();

    @Query("SELECT DISTINCT rp.permission FROM RolePermission rp ORDER BY rp.permission")
    List<String> findAllPermissions();

    @Query("SELECT rp FROM RolePermission rp WHERE rp.role = :role ORDER BY rp.permission")
    List<RolePermission> findByRole(@Param("role") String role);

    void deleteByPermission(String permission);
}
