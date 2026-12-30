package com.animationstudio.modules.projects.repository;

import java.util.List;
import java.util.UUID;

import com.animationstudio.modules.projects.domain.VideoProject;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface VideoProjectRepository extends JpaRepository<VideoProject, UUID> {

    Page<VideoProject> findByUserId(UUID userId, Pageable pageable);

    @Query("SELECT p FROM VideoProject p WHERE p.userId = :userId "
            + "AND LOWER(p.title) LIKE LOWER(CONCAT('%', :keyword, '%'))")
    Page<VideoProject> searchByUserId(@Param("userId") UUID userId, @Param("keyword") String keyword,
            Pageable pageable);

    @Query("SELECT a.id.assetId FROM VideoProjectAsset a WHERE a.id.projectId = :projectId")
    List<UUID> findAssetIdsByProjectId(@Param("projectId") UUID projectId);
}
