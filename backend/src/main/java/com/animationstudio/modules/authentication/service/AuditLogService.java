package com.animationstudio.modules.authentication.service;

import java.time.Instant;
import java.util.UUID;

import com.animationstudio.modules.authentication.domain.AuditLog;
import com.animationstudio.modules.authentication.dto.AuditLogEntry;
import com.animationstudio.modules.authentication.repository.AuditLogRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Records and queries administrative audit events. */
@Service
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    public AuditLogService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    /** Writes in a new transaction so a failed business action is still audited. */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(
            UUID actorId,
            String actorEmail,
            String action,
            String resourceType,
            String resourceId,
            String outcome,
            String detail) {
        String safeDetail = detail == null ? null : detail.substring(0, Math.min(detail.length(), 500));
        auditLogRepository.save(new AuditLog(
                UUID.randomUUID(),
                Instant.now(),
                actorId,
                actorEmail,
                action,
                resourceType,
                resourceId,
                outcome,
                safeDetail));
    }

    @Transactional(readOnly = true)
    public Page<AuditLogEntry> listLogs(
            Pageable pageable, String keyword, String outcome, String action) {
        Pageable safePageable = PageRequest.of(
                Math.max(0, pageable.getPageNumber()),
                Math.min(Math.max(1, pageable.getPageSize()), 100),
                pageable.getSort());
        return auditLogRepository
                .searchLogs(trimToNull(keyword), trimToNull(outcome), trimToNull(action), safePageable)
                .map(this::toEntry);
    }

    private AuditLogEntry toEntry(AuditLog log) {
        return new AuditLogEntry(
                log.getId(),
                log.getOccurredAt(),
                log.getActorId(),
                log.getActorEmail(),
                log.getAction(),
                log.getResourceType(),
                log.getResourceId(),
                log.getOutcome(),
                log.getDetail());
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
