package com.animationstudio.modules.authentication.service;

import java.util.Locale;
import java.util.UUID;

import com.animationstudio.modules.authentication.domain.User;
import com.animationstudio.modules.authentication.domain.UserRole;
import com.animationstudio.modules.authentication.repository.UserRepository;
import com.animationstudio.modules.authentication.repository.UserRoleRepository;
import com.animationstudio.modules.authentication.security.Rbac;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Seeds one demo account per role on startup (dev/test profiles only; never production).
 * Default credentials are configurable via environment; existing accounts are never
 * overwritten, so restarts are idempotent.
 */
@Service
@Profile({ "dev", "test" })
public class DataInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;
    private final PasswordEncoder passwordEncoder;
    private final boolean enabled;
    private final String defaultPassword;
    private final String userEmail;
    private final String providerEmail;
    private final String moderatorEmail;
    private final String adminEmail;
    private final String userPasswordHash;
    private final String providerPasswordHash;
    private final String moderatorPasswordHash;
    private final String adminPasswordHash;

    public DataInitializer(
            UserRepository userRepository,
            UserRoleRepository userRoleRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.data-init.enabled:false}") boolean enabled,
            @Value("${app.data-init.default-password:}") String defaultPassword,
            @Value("${app.data-init.user.email:${DATA_INIT_USER_EMAIL:user@studio.com}}") String userEmail,
            @Value("${app.data-init.provider.email:${DATA_INIT_PROVIDER_EMAIL:provider@studio.com}}") String providerEmail,
            @Value("${app.data-init.moderator.email:${DATA_INIT_MODERATOR_EMAIL:moderator@studio.com}}") String moderatorEmail,
            @Value("${app.data-init.admin.email:${DATA_INIT_ADMIN_EMAIL:admin@studio.com}}") String adminEmail,
            @Value("${app.data-init.user.password-hash:}") String userPasswordHash,
            @Value("${app.data-init.provider.password-hash:}") String providerPasswordHash,
            @Value("${app.data-init.moderator.password-hash:}") String moderatorPasswordHash,
            @Value("${app.data-init.admin.password-hash:}") String adminPasswordHash) {
        this.userRepository = userRepository;
        this.userRoleRepository = userRoleRepository;
        this.passwordEncoder = passwordEncoder;
        this.enabled = enabled;
        this.defaultPassword = defaultPassword;
        this.userEmail = userEmail;
        this.providerEmail = providerEmail;
        this.moderatorEmail = moderatorEmail;
        this.adminEmail = adminEmail;
        this.userPasswordHash = userPasswordHash;
        this.providerPasswordHash = providerPasswordHash;
        this.moderatorPasswordHash = moderatorPasswordHash;
        this.adminPasswordHash = adminPasswordHash;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!enabled) {
            log.debug("Data initialization disabled");
            return;
        }
        seed(Rbac.ROLE_USER, userEmail, userPasswordHash, "Creator", "USER", "Animator");
        seed(Rbac.ROLE_PROVIDER, providerEmail, providerPasswordHash, "Studio Provider", "PROVIDER", "Studio Owner");
        seed(Rbac.ROLE_MODERATOR, moderatorEmail, moderatorPasswordHash, "Moderator", "USER", "Content Moderator");
        seed(Rbac.ROLE_ADMIN, adminEmail, adminPasswordHash, "Administrator", "USER", "Platform Administrator");
    }

    private void seed(String role, String email, String configuredHash, String displayName,
            String accountType, String jobTitle) {
        if (isBlank(email)) {
            log.warn("Data init: skipping {} (email missing)", role);
            return;
        }
        String hash = resolveHash(configuredHash);
        if (hash == null) {
            return;
        }
        String normalized = email.trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmail(normalized)) {
            log.debug("Data init: {} account already exists at {}", role, normalized);
            return;
        }
        User user = new User(UUID.randomUUID(), normalized, hash, displayName);
        user.setAccountType(accountType);
        user.setJobTitle(jobTitle);
        user.setLocale("vi");
        if ("PROVIDER".equals(accountType)) {
            user.setStudioName(displayName + " Studio");
            user.setProviderAgreement(true);
        }
        userRepository.save(user);
        userRoleRepository.save(new UserRole(user.getId(), role));
        log.info("Data init: created {} account for {}", role, normalized);
    }

    private String resolveHash(String configuredHash) {
        if (!isBlank(configuredHash)) {
            String trimmed = configuredHash.trim();
            if (isBcrypt(trimmed)) {
                return trimmed;
            }
            log.warn("Data init: configured password hash is not BCrypt; skipping");
            return null;
        }
        if (isBlank(defaultPassword)) {
            log.warn("Data init: no demo password configured (DATA_INIT_DEMO_PASSWORD); skipping");
            return null;
        }
        return passwordEncoder.encode(defaultPassword);
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private static boolean isBcrypt(String hash) {
        return hash.startsWith("$2a$") || hash.startsWith("$2b$") || hash.startsWith("$2y$");
    }
}
