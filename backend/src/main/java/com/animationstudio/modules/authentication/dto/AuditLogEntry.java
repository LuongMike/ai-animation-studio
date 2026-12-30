package com.animationstudio.modules.authentication.dto;

import java.time.Instant;
import java.util.UUID;

public record AuditLogEntry(
        UUID id,
        Instant occurredAt,
        UUID actorId,
        String actorEmail,
        String action,
        String resourceType,
        String resourceId,
        String outcome,
        String detail) {
}
