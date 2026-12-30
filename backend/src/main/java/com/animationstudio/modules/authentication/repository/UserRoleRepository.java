package com.animationstudio.modules.authentication.repository;

import java.util.List;
import java.util.UUID;

import com.animationstudio.modules.authentication.domain.UserRole;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRoleRepository extends JpaRepository<UserRole, UUID> {

    @Query("SELECT ur FROM UserRole ur WHERE ur.userId = :userId")
    List<UserRole> findByUserId(@Param("userId") UUID userId);

    void deleteByUserId(UUID userId);
}
