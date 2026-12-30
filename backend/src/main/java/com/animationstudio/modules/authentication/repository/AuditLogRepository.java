package com.animationstudio.modules.authentication.repository;

import java.util.UUID;

import com.animationstudio.modules.authentication.domain.AuditLog;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AuditLogRepository extends JpaRepository<AuditLog, UUID> {

    @Query("""
            SELECT a FROM AuditLog a
            WHERE (:keyword IS NULL OR :keyword = ''
                OR LOWER(a.action) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(COALESCE(a.actorEmail, '')) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(COALESCE(a.detail, '')) LIKE LOWER(CONCAT('%', :keyword, '%')))
              AND (:outcome IS NULL OR :outcome = '' OR a.outcome = :outcome)
              AND (:action IS NULL OR :action = '' OR a.action = :action)
            """)
    Page<AuditLog> searchLogs(
            @Param("keyword") String keyword,
            @Param("outcome") String outcome,
            @Param("action") String action,
            Pageable pageable);
}
