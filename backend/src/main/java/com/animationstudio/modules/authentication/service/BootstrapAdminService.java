package com.animationstudio.modules.authentication.service;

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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates the initial ADMIN account from environment configuration when enabled.
 * Never accepts a plaintext password; a BCrypt hash is required.
 */
@Service
public class BootstrapAdminService implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(BootstrapAdminService.class);

    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;
    private final PasswordEncoder passwordEncoder;
    private final boolean enabled;
    private final String email;
    private final String passwordHash;

    public BootstrapAdminService(
            UserRepository userRepository,
            UserRoleRepository userRoleRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.security.bootstrap-admin.enabled:false}") boolean enabled,
            @Value("${app.security.bootstrap-admin.email:}") String email,
            @Value("${app.security.bootstrap-admin.password-hash:}") String passwordHash) {
        this.userRepository = userRepository;
        this.userRoleRepository = userRoleRepository;
        this.passwordEncoder = passwordEncoder;
        this.enabled = enabled;
        this.email = email;
        this.passwordHash = passwordHash;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!enabled) {
            return;
        }
        if (email == null || email.isBlank() || passwordHash == null || passwordHash.isBlank()) {
            log.warn("Bootstrap admin enabled but ADMIN_BOOTSTRAP_EMAIL / ADMIN_BOOTSTRAP_PASSWORD_HASH are empty; skipping");
            return;
        }
        if (!passwordHash.startsWith("$2a$") && !passwordHash.startsWith("$2b$")
                && !passwordHash.startsWith("$2y$")) {
            log.warn("Bootstrap admin password hash is not BCrypt; skipping");
            return;
        }
        String normalized = email.trim().toLowerCase(java.util.Locale.ROOT);
        if (userRepository.existsByEmail(normalized)) {
            return;
        }
        User admin = new User(UUID.randomUUID(), normalized, passwordHash, "Administrator");
        userRepository.save(admin);
        userRoleRepository.save(new UserRole(admin.getId(), Rbac.ROLE_ADMIN));
        log.info("Bootstrap admin created for {}", normalized);
    }
}
