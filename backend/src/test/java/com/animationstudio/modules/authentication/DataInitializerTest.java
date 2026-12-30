package com.animationstudio.modules.authentication;

import java.util.List;

import com.animationstudio.modules.authentication.service.DataInitializer;
import com.animationstudio.modules.authentication.security.Rbac;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "app.data-init.enabled=true",
        "app.data-init.default-password=Password123@",
        "app.data-init.user.email=seed-user@example.com",
        "app.data-init.provider.email=seed-provider@example.com",
        "app.data-init.moderator.email=seed-moderator@example.com",
        "app.data-init.admin.email=seed-admin@example.com"
})
class DataInitializerTest {

    @Autowired JdbcTemplate jdbc;
    @Autowired DataInitializer initializer;
    @Autowired PasswordEncoder passwordEncoder;

    @Test
    void cataloguesAndOneAccountPerRoleAreSeeded() {
        assertThat(passwordEncoder.matches("Password123@",
                jdbc.queryForObject("SELECT password_hash FROM users WHERE email = 'seed-user@example.com'", String.class))).isTrue();
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM ref_role", Integer.class)).isEqualTo(4);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM ref_permission", Integer.class)).isEqualTo(17);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM ref_account_type", Integer.class)).isEqualTo(2);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM ref_user_status", Integer.class)).isEqualTo(2);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM ref_locale", Integer.class)).isEqualTo(3);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM ref_provider_service_category", Integer.class)).isEqualTo(7);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM ref_role_permission", Integer.class)).isGreaterThanOrEqualTo(16);

        List<String> roles = jdbc.queryForList(
                "SELECT ur.role FROM user_roles ur JOIN users u ON u.id = ur.user_id "
                        + "WHERE u.email LIKE 'seed-%@example.com'", String.class);
        assertThat(roles).containsExactlyInAnyOrder(
                Rbac.ROLE_USER, Rbac.ROLE_PROVIDER, Rbac.ROLE_MODERATOR, Rbac.ROLE_ADMIN);

        // Idempotent: running again must not create duplicates.
        initializer.run(null);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM users WHERE email LIKE 'seed-%@example.com'",
                Integer.class)).isEqualTo(4);
    }
}
