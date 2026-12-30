package com.animationstudio.modules.authentication.service;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import com.animationstudio.modules.authentication.domain.User;
import com.animationstudio.modules.authentication.domain.UserRole;
import com.animationstudio.modules.authentication.dto.AuthResponse;
import com.animationstudio.modules.authentication.dto.ChangePasswordRequest;
import com.animationstudio.modules.authentication.dto.ForgotPasswordRequest;
import com.animationstudio.modules.authentication.dto.LoginRequest;
import com.animationstudio.modules.authentication.dto.PermissionRequest;
import com.animationstudio.modules.authentication.dto.RolePermissionMatrix;
import com.animationstudio.modules.authentication.dto.UserPermissionsResponse;
import com.animationstudio.modules.authentication.dto.RegisterRequest;
import com.animationstudio.modules.authentication.dto.RegisterResponse;
import com.animationstudio.modules.authentication.dto.ResetPasswordRequest;
import com.animationstudio.modules.authentication.dto.UpdateProfileRequest;
import com.animationstudio.modules.authentication.dto.UpdateRolesRequest;
import com.animationstudio.modules.authentication.dto.UserSummary;
import com.animationstudio.modules.authentication.repository.PasswordResetTokenRepository;
import com.animationstudio.modules.authentication.repository.RefreshTokenRepository;
import com.animationstudio.modules.authentication.repository.RolePermissionRepository;
import com.animationstudio.modules.authentication.repository.UserRepository;
import com.animationstudio.modules.authentication.repository.UserRoleRepository;
import com.animationstudio.modules.authentication.security.AuthUserDetailsService;
import com.animationstudio.modules.authentication.security.JwtService;
import com.animationstudio.modules.authentication.security.PasswordResetTokenService;
import com.animationstudio.modules.authentication.security.Rbac;
import com.animationstudio.modules.authentication.security.RefreshTokenService;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Core identity and RBAC operations for slice 1A. */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;
    private final RolePermissionRepository rolePermissionRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final PasswordResetTokenService passwordResetTokenService;
    private final AuthUserDetailsService userDetailsService;
    private final EffectivePermissionService effectivePermissionService;
    private final RolePermissionService rolePermissionService;
    private final AuditLogService auditLogService;

    public AuthService(
            UserRepository userRepository,
            UserRoleRepository userRoleRepository,
            RolePermissionRepository rolePermissionRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordResetTokenRepository passwordResetTokenRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            RefreshTokenService refreshTokenService,
            PasswordResetTokenService passwordResetTokenService,
            AuthUserDetailsService userDetailsService,
            EffectivePermissionService effectivePermissionService,
            RolePermissionService rolePermissionService,
            AuditLogService auditLogService) {
        this.userRepository = userRepository;
        this.userRoleRepository = userRoleRepository;
        this.rolePermissionRepository = rolePermissionRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
        this.passwordResetTokenService = passwordResetTokenService;
        this.userDetailsService = userDetailsService;
        this.effectivePermissionService = effectivePermissionService;
        this.rolePermissionService = rolePermissionService;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public RegisterResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "EMAIL_TAKEN");
        }
        if ("PROVIDER".equals(request.accountType())) {
            validateProviderRegistration(request);
        }
        User user = new User(UUID.randomUUID(), email,
                passwordEncoder.encode(request.password()), request.displayName().trim());
        user.setPhone(trimToNull(request.phone()));
        user.setJobTitle(trimToNull(request.jobTitle()));
        user.setOrganization(trimToNull(request.organization()));
        user.setBio(trimToNull(request.bio()));
        user.setLocale(trimToNull(request.locale()) != null ? request.locale().trim() : "vi");
        user.setAccountType(request.accountType());
        if ("PROVIDER".equals(request.accountType())) {
            user.setStudioName(request.studioName().trim());
            user.setTaxCode(trimToNull(request.taxCode()));
            user.setWebsiteUrl(trimToNull(request.websiteUrl()));
            user.setPortfolioUrl(request.portfolioUrl().trim());
            user.setServiceCategories(request.serviceCategories().trim());
            user.setProviderAgreement(true);
        }
        userRepository.save(user);
        String role = "PROVIDER".equals(request.accountType()) ? Rbac.ROLE_PROVIDER : Rbac.ROLE_USER;
        userRoleRepository.save(new UserRole(user.getId(), role));
        return new RegisterResponse(user.getId(), user.getEmail(), user.getDisplayName(),
                List.of(role));
    }

    private static void validateProviderRegistration(RegisterRequest request) {
        if (isBlank(request.studioName()) || request.studioName().trim().length() < 2) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "STUDIO_NAME_REQUIRED");
        }
        if (isBlank(request.portfolioUrl()) || !isHttpUrl(request.portfolioUrl())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "PORTFOLIO_URL_INVALID");
        }
        if (!isBlank(request.websiteUrl()) && !isHttpUrl(request.websiteUrl())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "WEBSITE_URL_INVALID");
        }
        if (isBlank(request.serviceCategories())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "SERVICE_CATEGORIES_REQUIRED");
        }
        if (!request.providerAgreement()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "PROVIDER_AGREEMENT_REQUIRED");
        }
    }

    private static boolean isHttpUrl(String value) {
        try {
            java.net.URI uri = java.net.URI.create(value.trim());
            return ("http".equalsIgnoreCase(uri.getScheme()) || "https".equalsIgnoreCase(uri.getScheme()))
                    && uri.getHost() != null && !uri.getHost().isBlank();
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    @Transactional
    public AuthResult login(LoginRequest request) {
        String email = normalizeEmail(request.email());
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS"));
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS");
        }
        if (!user.isActive()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "ACCOUNT_SUSPENDED");
        }
        return buildAuthResult(user);
    }

    @Transactional(noRollbackFor = RefreshTokenService.InvalidRefreshException.class)
    public AuthResult refresh(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "INVALID_REFRESH_TOKEN");
        }
        try {
            RefreshTokenService.RotationResult rotated = refreshTokenService.rotate(rawToken);
            User user = userRepository.findById(rotated.userId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "INVALID_REFRESH_TOKEN"));
            return buildAuthResult(user, rotated.newRawToken());
        } catch (RefreshTokenService.InvalidRefreshException ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "INVALID_REFRESH_TOKEN");
        }
    }

    @Transactional
    public void logout(String rawToken) {
        if (rawToken != null && !rawToken.isBlank()) {
            refreshTokenService.revoke(rawToken);
        }
    }

    @Transactional
    public String requestPasswordReset(ForgotPasswordRequest request) {
        return userRepository.findByEmail(normalizeEmail(request.email()))
                .filter(User::isActive)
                .map(user -> passwordResetTokenService.issue(user.getId()))
                .orElse("");
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        UUID userId;
        try {
            userId = passwordResetTokenService.consume(request.token());
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "INVALID_RESET_TOKEN");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "INVALID_RESET_TOKEN"));
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        refreshTokenService.revokeAllForUser(userId);
        passwordResetTokenRepository.deleteByUserId(userId);
    }

    @Transactional(readOnly = true)
    public UserSummary getProfile(UUID userId) {
        return toSummary(requireUser(userId));
    }

    @Transactional
    public UserSummary updateProfile(UUID userId, UpdateProfileRequest request) {
        User user = requireUser(userId);
        user.setDisplayName(request.displayName().trim());
        if (request.locale() != null && !request.locale().isBlank()) {
            user.setLocale(request.locale().trim());
        }
        user.setPhone(trimToNull(request.phone()));
        if (request.jobTitle() != null && !request.jobTitle().isBlank()) {
            user.setJobTitle(request.jobTitle().trim());
        }
        user.setOrganization(trimToNull(request.organization()));
        user.setBio(trimToNull(request.bio()));
        userRepository.save(user);
        return toSummary(user);
    }

    @Transactional
    public void changePassword(UUID userId, ChangePasswordRequest request) {
        User user = requireUser(userId);
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "INVALID_CURRENT_PASSWORD");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        refreshTokenService.revokeAllForUser(userId);
    }

    @Transactional(readOnly = true)
    public Page<UserSummary> listUsers(
            Pageable pageable, String keyword, String status, String role) {
        Pageable safePageable = PageRequest.of(
                Math.max(0, pageable.getPageNumber()),
                Math.min(Math.max(1, pageable.getPageSize()), 100),
                pageable.getSort());
        String normalizedKeyword = trimToNull(keyword);
        String normalizedStatus = trimToNull(status);
        String normalizedRole = trimToNull(role);
        return userRepository
                .searchUsers(normalizedKeyword, normalizedStatus, normalizedRole, safePageable)
                .map(this::toSummary);
    }

    @Transactional(readOnly = true)
    public UserSummary getUser(UUID userId) {
        return toSummary(requireUser(userId));
    }

    @Transactional
    public UserSummary updateRoles(UUID userId, UpdateRolesRequest request) {
        User user = requireUser(userId);
        List<String> roles = Rbac.validateRoles(request.roles());
        userRoleRepository.deleteByUserId(userId);
        roles.forEach(role -> userRoleRepository.save(new UserRole(userId, role)));
        refreshTokenService.revokeAllForUser(userId);
        return toSummary(user);
    }

    @Transactional
    public void suspend(UUID userId) {
        User user = requireUser(userId);
        if (hasAdminRole(userId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "CANNOT_SUSPEND_ADMIN");
        }
        user.setStatus(User.STATUS_SUSPENDED);
        userRepository.save(user);
        refreshTokenService.revokeAllForUser(userId);
    }

    @Transactional
    public void reactivate(UUID userId) {
        User user = requireUser(userId);
        if (!user.isActive()) {
            user.setStatus(User.STATUS_ACTIVE);
            userRepository.save(user);
        }
    }

    private AuthResult buildAuthResult(User user) {
        return buildAuthResult(user, refreshTokenService.issue(user.getId()));
    }

    private AuthResult buildAuthResult(User user, String refreshToken) {
        return new AuthResult(
                new AuthResponse(
                        jwtService.issueAccessToken(user.getId()),
                        "Bearer",
                        jwtService.getAccessTtlSeconds(),
                        toSummary(user)),
                refreshToken);
    }

    @Transactional(readOnly = true)
    public UserPermissionsResponse getUserPermissions(UUID userId) {
        User user = requireUser(userId);
        List<String> roles = userRoleRepository.findByUserId(userId).stream()
                .map(UserRole::getRole)
                .sorted()
                .toList();
        return new UserPermissionsResponse(
                user.getId().toString(), user.getEmail(), user.getDisplayName(),
                roles, effectivePermissionService.resolve(userId, roles));
    }

    @Transactional
    public UserPermissionsResponse updateUserPermissions(
            UUID userId, List<String> permissions, UUID actorId, String actorEmail) {
        requireUser(userId);
        List<String> effective = effectivePermissionService.replaceUserOverrides(
                userId, permissions, actorId, actorEmail, auditLogService);
        String email = requireUser(userId).getEmail();
        List<String> roles = userRoleRepository.findByUserId(userId).stream()
                .map(UserRole::getRole)
                .sorted()
                .toList();
        return new UserPermissionsResponse(userId.toString(), email, requireUser(userId).getDisplayName(),
                roles, effective);
    }

    @Transactional(readOnly = true)
    public RolePermissionMatrix getPermissionMatrix() {
        return rolePermissionService.getMatrix();
    }

    @Transactional
    public RolePermissionMatrix updateRolePermissions(
            String role, List<String> permissions, UUID actorId, String actorEmail) {
        return rolePermissionService.updateRolePermissions(role, permissions, actorId, actorEmail);
    }

    @Transactional
    public RolePermissionMatrix createPermission(
            PermissionRequest request, UUID actorId, String actorEmail) {
        return rolePermissionService.createPermission(
                request.code(), request.displayName(), request.description(), actorId, actorEmail);
    }

    @Transactional
    public RolePermissionMatrix updatePermission(
            String code, PermissionRequest request, UUID actorId, String actorEmail) {
        return rolePermissionService.updatePermission(
                code, request.displayName(), request.description(), actorId, actorEmail);
    }

    @Transactional
    public RolePermissionMatrix deletePermission(String code, UUID actorId, String actorEmail) {
        return rolePermissionService.deletePermission(code, actorId, actorEmail);
    }

    private User requireUser(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND"));
    }

    private boolean hasAdminRole(UUID userId) {
        return userRoleRepository.findByUserId(userId).stream()
                .anyMatch(role -> Rbac.ROLE_ADMIN.equals(role.getRole()));
    }

    private UserSummary toSummary(User user) {
        List<String> roles = userRoleRepository.findByUserId(user.getId()).stream()
                .map(UserRole::getRole)
                .sorted()
                .toList();
        List<String> permissions = effectivePermissionService.resolve(user.getId(), roles);
        return new UserSummary(user.getId(), user.getEmail(), user.getDisplayName(),
                user.getStatus(), user.getLocale(),
                user.getCreatedAt() == null ? null : user.getCreatedAt().toString(),
                user.getPhone(), user.getJobTitle(),
                user.getOrganization(), user.getBio(), user.getAccountType(), user.getStudioName(),
                user.getTaxCode(), user.getWebsiteUrl(), user.getPortfolioUrl(),
                user.getServiceCategories(), user.isProviderAgreement(), roles, permissions);
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
