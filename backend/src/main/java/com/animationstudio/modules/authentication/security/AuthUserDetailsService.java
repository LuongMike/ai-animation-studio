package com.animationstudio.modules.authentication.security;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import com.animationstudio.modules.authentication.domain.User;
import com.animationstudio.modules.authentication.domain.UserRole;
import com.animationstudio.modules.authentication.repository.RefreshTokenRepository;
import com.animationstudio.modules.authentication.service.EffectivePermissionService;
import com.animationstudio.modules.authentication.repository.RolePermissionRepository;
import com.animationstudio.modules.authentication.repository.UserRepository;
import com.animationstudio.modules.authentication.repository.UserRoleRepository;

import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Loads authoritative roles and permissions from PostgreSQL on every authenticated request. */
@Service
public class AuthUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;
    private final RolePermissionRepository rolePermissionRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final EffectivePermissionService effectivePermissionService;

    public AuthUserDetailsService(
            UserRepository userRepository,
            UserRoleRepository userRoleRepository,
            RolePermissionRepository rolePermissionRepository,
            RefreshTokenRepository refreshTokenRepository,
            EffectivePermissionService effectivePermissionService) {
        this.userRepository = userRepository;
        this.userRoleRepository = userRoleRepository;
        this.rolePermissionRepository = rolePermissionRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.effectivePermissionService = effectivePermissionService;
    }

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String userId) throws UsernameNotFoundException {
        UUID id;
        try {
            id = UUID.fromString(userId);
        } catch (IllegalArgumentException ex) {
            throw new UsernameNotFoundException("Invalid user id", ex);
        }
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));

        List<String> roles = userRoleRepository.findByUserId(id).stream()
                .map(UserRole::getRole)
                .toList();
        Set<String> permissions = new java.util.HashSet<>(effectivePermissionService.resolve(id, roles));

        List<SimpleGrantedAuthority> authorities = new java.util.ArrayList<>();
        roles.forEach(role -> authorities.add(new SimpleGrantedAuthority("ROLE_" + role)));
        permissions.forEach(permission -> authorities.add(new SimpleGrantedAuthority(permission)));

        return org.springframework.security.core.userdetails.User.builder()
                .username(user.getId().toString())
                .password(user.getPasswordHash())
                .disabled(!user.isActive())
                .accountLocked(!user.isActive())
                .authorities(authorities)
                .build();
    }

    @Transactional(readOnly = true)
    public AuthPrincipal loadPrincipal(UUID userId) {
        UserDetails details = loadUserByUsername(userId.toString());
        List<String> roles = userRoleRepository.findByUserId(userId).stream()
                .map(UserRole::getRole)
                .sorted()
                .toList();
        List<String> permissions = effectivePermissionService.resolve(userId, roles);
        return new AuthPrincipal(userId, roles, permissions, details.isEnabled());
    }

    public record AuthPrincipal(UUID userId, List<String> roles, List<String> permissions, boolean enabled) {
    }
}
