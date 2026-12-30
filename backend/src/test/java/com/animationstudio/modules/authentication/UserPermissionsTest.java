package com.animationstudio.modules.authentication;

import java.util.List;
import java.util.UUID;

import com.animationstudio.modules.authentication.domain.RefPermission;
import com.animationstudio.modules.authentication.domain.User;
import com.animationstudio.modules.authentication.domain.UserPermission;
import com.animationstudio.modules.authentication.domain.UserRole;
import com.animationstudio.modules.authentication.repository.RefPermissionRepository;
import com.animationstudio.modules.authentication.repository.UserPermissionRepository;
import com.animationstudio.modules.authentication.repository.UserRepository;
import com.animationstudio.modules.authentication.repository.UserRoleRepository;
import com.animationstudio.modules.authentication.service.EffectivePermissionService;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;

/** Verifies per-account permission grants and revocations on top of role grants. */
@SpringBootTest
@ActiveProfiles("test")
@Transactional
class UserPermissionsTest {

    @Autowired
    private EffectivePermissionService effectivePermissionService;

    @Autowired
    private RefPermissionRepository refPermissionRepository;

    @Autowired
    private UserPermissionRepository userPermissionRepository;

    @Autowired
    private UserRoleRepository userRoleRepository;

    @Autowired
    private UserRepository userRepository;

    @Test
    void userGrantAndRevokeOverrideRolePermissions() {
        List<RefPermission> all = refPermissionRepository.findAllByOrderByCodeAsc();
        String extra = all.stream().map(RefPermission::getCode)
                .filter(code -> code.startsWith("project:"))
                .findFirst().orElseThrow();
        User user = userRepository.save(new User(UUID.randomUUID(),
                "perm-test-" + UUID.randomUUID() + "@example.com", "hashed-password", "Permission Test"));
        UUID userId = user.getId();
        userRoleRepository.save(new UserRole(userId, "USER"));
        assertThat(effectivePermissionService.resolve(userId)).doesNotContain("admin:users:read");

        userPermissionRepository.save(new UserPermission(userId, extra, true));
        userPermissionRepository.save(new UserPermission(userId, "profile:read", false));
        List<String> effective = effectivePermissionService.resolve(userId);
        assertThat(effective).contains(extra).doesNotContain("profile:read");
    }
}
