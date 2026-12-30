package com.animationstudio.modules.authentication.web;

import java.util.UUID;

import com.animationstudio.modules.authentication.domain.AuditLog;
import com.animationstudio.modules.authentication.dto.AuditLogEntry;
import com.animationstudio.modules.authentication.dto.AuthResponse;
import com.animationstudio.modules.authentication.dto.ChangePasswordRequest;
import com.animationstudio.modules.authentication.dto.DevResetTokenResponse;
import com.animationstudio.modules.authentication.dto.ForgotPasswordRequest;
import com.animationstudio.modules.authentication.dto.LoginRequest;
import com.animationstudio.modules.authentication.dto.PermissionRequest;
import com.animationstudio.modules.authentication.dto.UserPermissionsResponse;
import com.animationstudio.modules.authentication.dto.RegisterRequest;
import com.animationstudio.modules.authentication.dto.RegisterResponse;
import com.animationstudio.modules.authentication.dto.ResetPasswordRequest;
import com.animationstudio.modules.authentication.dto.RolePermissionMatrix;
import com.animationstudio.modules.authentication.dto.UpdateProfileRequest;
import com.animationstudio.modules.authentication.dto.UpdateRolesRequest;
import com.animationstudio.modules.authentication.dto.UpdateRolePermissionsRequest;
import com.animationstudio.modules.authentication.dto.UserSummary;
import com.animationstudio.modules.authentication.security.AuthRateLimiter;
import com.animationstudio.modules.authentication.security.RefreshTokenService;
import com.animationstudio.modules.authentication.service.AuditLogService;
import com.animationstudio.modules.authentication.service.AuthAuditService;
import com.animationstudio.modules.authentication.service.AuthResult;
import com.animationstudio.modules.authentication.service.AuthService;
import com.animationstudio.modules.authentication.service.PasswordResetMailService;
import com.animationstudio.modules.authentication.service.RolePermissionService;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class AuthController {

    public static final String REFRESH_COOKIE = "refresh_token";

    private final AuthService authService;
    private final AuditLogService auditLogService;
    private final AuthAuditService authAuditService;
    private final RolePermissionService rolePermissionService;
    private final AuthRateLimiter authRateLimiter;
    private final PasswordResetMailService passwordResetMailService;
    private final boolean cookieSecure;
    private final boolean devResetTokenExposure;
    private final long refreshTtlSeconds;

    public AuthController(
            AuthService authService,
            AuditLogService auditLogService,
            AuthAuditService authAuditService,
            RolePermissionService rolePermissionService,
            AuthRateLimiter authRateLimiter,
            PasswordResetMailService passwordResetMailService,
            @Value("${app.security.cookie.secure:false}") boolean cookieSecure,
            @Value("${app.security.dev-reset-token:false}") boolean devResetTokenExposure,
            RefreshTokenService refreshTokenService) {
        this.authService = authService;
        this.auditLogService = auditLogService;
        this.authAuditService = authAuditService;
        this.rolePermissionService = rolePermissionService;
        this.authRateLimiter = authRateLimiter;
        this.passwordResetMailService = passwordResetMailService;
        this.cookieSecure = cookieSecure;
        this.devResetTokenExposure = devResetTokenExposure;
        this.refreshTtlSeconds = refreshTokenService.getRefreshTtlSeconds();
    }

    @PostMapping("/auth/register")
    public ResponseEntity<RegisterResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/auth/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request, HttpServletRequest servletRequest,
            HttpServletResponse response) {
        try {
            authRateLimiter.check("login", clientIp(servletRequest), request.email());
            AuthResult result = authService.login(request);
            authAuditService.recordLoginSuccess(result.response().user().id(), result.response().user().email());
            setRefreshCookie(response, result.rawRefreshToken());
            return ResponseEntity.ok(result.response());
        } catch (ResponseStatusException ex) {
            authAuditService.recordLoginFailure(request.email(), ex.getReason());
            throw ex;
        }
    }

    @PostMapping("/auth/refresh")
    public ResponseEntity<AuthResponse> refresh(
            HttpServletRequest request, HttpServletResponse response) {
        String raw = readRefreshCookie(request);
        AuthResult result = authService.refresh(raw);
        setRefreshCookie(response, result.rawRefreshToken());
        return ResponseEntity.ok(result.response());
    }

    @PostMapping("/auth/logout")
    public ResponseEntity<Void> logout(
            @AuthenticationPrincipal UserDetails principal,
            HttpServletRequest request, HttpServletResponse response) {
        String raw = readRefreshCookie(request);
        authService.logout(raw);
        if (principal != null) {
            authAuditService.recordLogout(userId(principal), principal.getUsername());
        }
        clearRefreshCookie(response);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/auth/forgot-password")
    public ResponseEntity<?> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request, HttpServletRequest servletRequest) {
        authRateLimiter.check("forgot", clientIp(servletRequest), request.email());
        String rawToken = authService.requestPasswordReset(request);
        if (rawToken != null && !rawToken.isBlank()) {
            passwordResetMailService.sendResetLink(request.email().trim().toLowerCase(java.util.Locale.ROOT), rawToken);
        }
        // Always 202 with no user enumeration; only expose the token in dev mode for manual testing.
        if (devResetTokenExposure && rawToken != null && !rawToken.isBlank()) {
            return ResponseEntity.accepted().body(new DevResetTokenResponse(
                    request.email().trim().toLowerCase(java.util.Locale.ROOT), rawToken, 900));
        }
        return ResponseEntity.accepted().build();
    }

    @PostMapping("/auth/reset-password")
    public ResponseEntity<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        authService.resetPassword(request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/users/me")
    public UserSummary getProfile(@AuthenticationPrincipal UserDetails principal) {
        return authService.getProfile(userId(principal));
    }

    @PutMapping("/users/me")
    public UserSummary updateProfile(
            @AuthenticationPrincipal UserDetails principal,
            @Valid @RequestBody UpdateProfileRequest request) {
        return authService.updateProfile(userId(principal), request);
    }

    @PutMapping("/users/me/password")
    public ResponseEntity<Void> changePassword(
            @AuthenticationPrincipal UserDetails principal,
            @Valid @RequestBody ChangePasswordRequest request) {
        authService.changePassword(userId(principal), request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/admin/users")
    @PreAuthorize("hasAuthority('admin:users:read')")
    public Page<UserSummary> listUsers(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String role,
            Pageable pageable) {
        return authService.listUsers(pageable, keyword, status, role);
    }

    @GetMapping("/admin/users/{id}")
    @PreAuthorize("hasAuthority('admin:users:read')")
    public UserSummary getUser(@PathVariable UUID id) {
        return authService.getUser(id);
    }

    @PutMapping("/admin/users/{id}/roles")
    @PreAuthorize("hasAuthority('admin:roles:write')")
    public UserSummary updateRoles(
            @AuthenticationPrincipal UserDetails principal,
            @PathVariable UUID id, @Valid @RequestBody UpdateRolesRequest request) {
        UserSummary updated = authService.updateRoles(id, request);
        auditLogService.record(
                userId(principal),
                principal.getUsername(),
                "USER_ROLES_UPDATE",
                "USER",
                id.toString(),
                AuditLog.OUTCOME_SUCCESS,
                "roles=" + updated.roles());
        return updated;
    }

    @PostMapping("/admin/users/{id}/suspend")
    @PreAuthorize("hasAuthority('admin:users:write')")
    public ResponseEntity<Void> suspend(
            @AuthenticationPrincipal UserDetails principal, @PathVariable UUID id) {
        authService.suspend(id);
        auditLogService.record(
                userId(principal), principal.getUsername(),
                "USER_SUSPEND", "USER", id.toString(), AuditLog.OUTCOME_SUCCESS, null);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/admin/users/{id}/reactivate")
    @PreAuthorize("hasAuthority('admin:users:write')")
    public ResponseEntity<Void> reactivate(
            @AuthenticationPrincipal UserDetails principal, @PathVariable UUID id) {
        authService.reactivate(id);
        auditLogService.record(
                userId(principal), principal.getUsername(),
                "USER_REACTIVATE", "USER", id.toString(), AuditLog.OUTCOME_SUCCESS, null);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/admin/permissions")
    @PreAuthorize("hasAuthority('admin:permissions:write')")
    public RolePermissionMatrix getPermissionMatrix() {
        return rolePermissionService.getMatrix();
    }

    @PutMapping("/admin/permissions/{role}")
    @PreAuthorize("hasAuthority('admin:permissions:write')")
    public RolePermissionMatrix updateRolePermissions(
            @AuthenticationPrincipal UserDetails principal,
            @PathVariable String role,
            @RequestBody UpdateRolePermissionsRequest request) {
        return rolePermissionService.updateRolePermissions(
                role, request.permissions(), userId(principal), principal.getUsername());
    }

    @PostMapping("/admin/permissions")
    @PreAuthorize("hasAuthority('admin:permissions:write')")
    public RolePermissionMatrix createPermission(
            @AuthenticationPrincipal UserDetails principal,
            @Valid @RequestBody PermissionRequest request) {
        return authService.createPermission(request, userId(principal), principal.getUsername());
    }

    @PutMapping("/admin/permissions/definition/{code}")
    @PreAuthorize("hasAuthority('admin:permissions:write')")
    public RolePermissionMatrix updatePermission(
            @AuthenticationPrincipal UserDetails principal,
            @PathVariable String code,
            @Valid @RequestBody PermissionRequest request) {
        return authService.updatePermission(code, request, userId(principal), principal.getUsername());
    }

    @DeleteMapping("/admin/permissions/definition/{code}")
    @PreAuthorize("hasAuthority('admin:permissions:write')")
    public RolePermissionMatrix deletePermission(
            @AuthenticationPrincipal UserDetails principal,
            @PathVariable String code) {
        return authService.deletePermission(code, userId(principal), principal.getUsername());
    }

    @GetMapping("/admin/users/{id}/permissions")
    @PreAuthorize("hasAuthority('admin:permissions:write')")
    public UserPermissionsResponse getUserPermissions(@PathVariable UUID id) {
        return authService.getUserPermissions(id);
    }

    @PutMapping("/admin/users/{id}/permissions")
    @PreAuthorize("hasAuthority('admin:permissions:write')")
    public UserPermissionsResponse updateUserPermissions(
            @AuthenticationPrincipal UserDetails principal,
            @PathVariable UUID id,
            @RequestBody UpdateRolePermissionsRequest request) {
        return authService.updateUserPermissions(
                id, request.permissions(), userId(principal), principal.getUsername());
    }
    @GetMapping("/admin/logs")
    @PreAuthorize("hasAuthority('admin:logs:read')")
    public Page<AuditLogEntry> listLogs(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String outcome,
            @RequestParam(required = false) String action,
            Pageable pageable) {
        return auditLogService.listLogs(pageable, keyword, outcome, action);
    }

    private UUID userId(UserDetails principal) {
        return UUID.fromString(principal.getUsername());
    }

    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    private String readRefreshCookie(HttpServletRequest request) {
        if (request.getCookies() == null) {
            return null;
        }
        for (Cookie cookie : request.getCookies()) {
            if (REFRESH_COOKIE.equals(cookie.getName())) {
                return cookie.getValue();
            }
        }
        return null;
    }

    private void setRefreshCookie(HttpServletResponse response, String rawToken) {
        if (rawToken == null) {
            return;
        }
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, rawToken)
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite("Lax")
                .path("/api/v1/auth")
                .maxAge(refreshTtlSeconds)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void clearRefreshCookie(HttpServletResponse response) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, "")
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite("Lax")
                .path("/api/v1/auth")
                .maxAge(0)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
