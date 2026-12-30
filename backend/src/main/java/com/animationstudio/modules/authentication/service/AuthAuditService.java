package com.animationstudio.modules.authentication.service;

import java.util.UUID;

import com.animationstudio.modules.authentication.domain.AuditLog;

import org.springframework.stereotype.Service;

/** Audit trail for authentication events (login success/failure and logout). */
@Service
public class AuthAuditService {

    public static final String ACTION_LOGIN_SUCCESS = "AUTH_LOGIN_SUCCESS";
    public static final String ACTION_LOGIN_FAILURE = "AUTH_LOGIN_FAILURE";
    public static final String ACTION_LOGOUT = "AUTH_LOGOUT";

    private final AuditLogService auditLogService;

    public AuthAuditService(AuditLogService auditLogService) {
        this.auditLogService = auditLogService;
    }

    public void recordLoginSuccess(UUID actorId, String actorEmail) {
        record(actorId, actorEmail, ACTION_LOGIN_SUCCESS, AuditLog.OUTCOME_SUCCESS, null);
    }

    public void recordLoginFailure(String email, String reason) {
        record(null, trim(email), ACTION_LOGIN_FAILURE, AuditLog.OUTCOME_FAILURE, reason);
    }

    public void recordLogout(UUID actorId, String actorEmail) {
        record(actorId, actorEmail, ACTION_LOGOUT, AuditLog.OUTCOME_SUCCESS, null);
    }

    private void record(
            UUID actorId, String actorEmail, String action, String outcome, String detail) {
        auditLogService.record(actorId, actorEmail, action, "AUTH", actorEmail, outcome, detail);
    }

    private static String trim(String value) {
        return value == null ? null : value.trim();
    }
}
