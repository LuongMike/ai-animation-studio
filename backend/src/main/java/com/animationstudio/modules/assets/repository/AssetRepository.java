package com.animationstudio.modules.assets.repository;

import java.util.List;
import java.util.UUID;

import com.animationstudio.modules.assets.domain.Asset;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AssetRepository extends JpaRepository<Asset, UUID> {

    Page<Asset> findByUserId(UUID userId, Pageable pageable);

    Page<Asset> findByUserIdAndCategory(UUID userId, String category, Pageable pageable);

    @Query("SELECT a FROM Asset a WHERE a.userId = :userId AND LOWER(a.name) LIKE LOWER(CONCAT('%', :keyword, '%'))")
    Page<Asset> searchByUserId(@Param("userId") UUID userId, @Param("keyword") String keyword, Pageable pageable);

    @Query("SELECT a FROM Asset a WHERE a.userId = :userId AND a.category = :category "
            + "AND LOWER(a.name) LIKE LOWER(CONCAT('%', :keyword, '%'))")
    Page<Asset> searchByUserIdAndCategory(@Param("userId") UUID userId, @Param("category") String category,
            @Param("keyword") String keyword, Pageable pageable);

    @Query("SELECT COUNT(a) FROM Asset a WHERE a.userId = :userId AND a.category = :category")
    long countByUserIdAndCategory(@Param("userId") UUID userId, @Param("category") String category);

    @Query("SELECT a.category FROM Asset a WHERE a.userId = :userId GROUP BY a.category")
    List<String> findCategoriesByUserId(@Param("userId") UUID userId);
}
