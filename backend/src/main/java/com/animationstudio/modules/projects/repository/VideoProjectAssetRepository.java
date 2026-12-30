package com.animationstudio.modules.projects.repository;

import java.util.List;
import java.util.UUID;

import com.animationstudio.modules.projects.domain.VideoProjectAsset;
import com.animationstudio.modules.projects.domain.VideoProjectAssetId;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface VideoProjectAssetRepository extends JpaRepository<VideoProjectAsset, VideoProjectAssetId> {

    @Query("SELECT a.id.projectId FROM VideoProjectAsset a WHERE a.id.assetId = :assetId")
    List<UUID> findProjectIdsByAssetId(@Param("assetId") UUID assetId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("DELETE FROM VideoProjectAsset a WHERE a.id.projectId = :projectId")
    void deleteByProjectId(@Param("projectId") UUID projectId);
}
