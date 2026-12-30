package com.animationstudio.modules.authentication.repository;

import java.util.List;

import com.animationstudio.modules.authentication.domain.UserRole;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface RefUserRoleRepository extends JpaRepository<UserRole, UserRole.UserRoleId> {

    @Query("SELECT DISTINCT ur.role FROM UserRole ur ORDER BY ur.role")
    List<String> findDistinctRoles();
}