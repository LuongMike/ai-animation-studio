package com.animationstudio.modules.authentication.repository;

import java.util.List;
import java.util.UUID;

import com.animationstudio.modules.authentication.domain.UserPermission;
import com.animationstudio.modules.authentication.domain.UserPermission.UserPermissionId;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UserPermissionRepository extends JpaRepository<UserPermission, UserPermissionId> {

    List<UserPermission> findByUserId(UUID userId);

    void deleteByUserId(UUID userId);
}