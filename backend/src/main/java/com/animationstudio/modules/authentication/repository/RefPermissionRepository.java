package com.animationstudio.modules.authentication.repository;

import java.util.List;

import com.animationstudio.modules.authentication.domain.RefPermission;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface RefPermissionRepository extends JpaRepository<RefPermission, String> {

    List<RefPermission> findAllByOrderByCodeAsc();
}
