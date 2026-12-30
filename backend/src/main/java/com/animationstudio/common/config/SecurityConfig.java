package com.animationstudio.common.config;

import com.animationstudio.modules.authentication.security.AuthUserDetailsService;
import com.animationstudio.modules.authentication.security.JwtAuthenticationFilter;
import com.animationstudio.modules.authentication.security.Rbac;
import javax.crypto.spec.SecretKeySpec;

import java.nio.charset.StandardCharsets;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import com.nimbusds.jose.jwk.source.JWKSource;
import com.nimbusds.jose.proc.SecurityContext;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfigurationSource;

/**
 * Phase 1A security: stateless JWT + authoritative DB-backed RBAC.
 * Health endpoints remain public; everything else is denied by default unless
 * explicitly permitted by the rules below.
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private static final String[] PUBLIC_ENDPOINTS = {
            "/actuator/health",
            "/actuator/health/**",
            "/actuator/info",
            "/api/v1/system/health",
            "/api/v1/auth/register",
            "/api/v1/auth/login",
            "/api/v1/auth/refresh",
            "/api/v1/auth/logout",
            "/api/v1/auth/forgot-password",
            "/api/v1/auth/reset-password"
    };

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    public JWKSource<SecurityContext> jwkSource(
            @Value("${app.security.jwt.secret:}") String secret) {
        byte[] keyBytes = secret == null ? new byte[0] : secret.getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < 32) {
            throw new IllegalStateException(
                    "JWT_SECRET (app.security.jwt.secret) must be set to at least 32 bytes. "
                            + "When running Maven directly, export it in the shell or use scripts/run-backend-dev.ps1 "
                            + "which loads the root .env automatically.");
        }
        SecretKeySpec key = new SecretKeySpec(keyBytes, "HmacSHA256");
        com.nimbusds.jose.jwk.OctetSequenceKey jwk =
                new com.nimbusds.jose.jwk.OctetSequenceKey.Builder(key)
                        .keyID("animation-studio-hs256")
                        .algorithm(com.nimbusds.jose.JWSAlgorithm.HS256)
                        .build();
        return new ImmutableJWKSet<>(new JWKSet(jwk));
    }

    @Bean
    public JwtEncoder jwtEncoder(JWKSource<SecurityContext> jwkSource) {
        return new NimbusJwtEncoder(jwkSource);
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    public UserDetailsService userDetailsService(AuthUserDetailsService service) {
        return service;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            CorsConfigurationSource corsConfigurationSource,
            JwtAuthenticationFilter jwtAuthenticationFilter) throws Exception {
        return http
                .cors(cors -> cors.configurationSource(corsConfigurationSource))
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(PUBLIC_ENDPOINTS).permitAll()
                        .requestMatchers("/api/v1/users/me", "/api/v1/users/me/**")
                        .hasAuthority(Rbac.P_PROFILE_READ)
                        .requestMatchers("/api/v1/credentials", "/api/v1/credentials/**")
                        .hasAuthority(Rbac.P_CREDENTIAL_MANAGE)
                        .requestMatchers("/api/v1/assets", "/api/v1/assets/**")
                        .hasAuthority(Rbac.P_ASSET_READ)
                        .requestMatchers("/api/v1/projects", "/api/v1/projects/**")
                        .hasAuthority(Rbac.P_PROJECT_READ)
                        .requestMatchers("/api/v1/admin/users", "/api/v1/admin/users/**")
                        .hasAuthority(Rbac.P_ADMIN_USERS_READ)
                        .requestMatchers("/api/v1/admin/permissions", "/api/v1/admin/permissions/**")
                        .hasAuthority("admin:permissions:write")
                        .requestMatchers("/api/v1/admin/logs", "/api/v1/admin/logs/**")
                        .hasAuthority("admin:logs:read")
                        .anyRequest().denyAll())
                .httpBasic(httpBasic -> httpBasic.disable())
                .formLogin(formLogin -> formLogin.disable())
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((request, response, authException) -> {
                            response.setStatus(401);
                            response.setContentType("application/problem+json");
                            response.getWriter().write(
                                    "{\"type\":\"about:blank\",\"title\":\"Unauthorized\",\"status\":401,\"code\":\"AUTH_REQUIRED\"}");
                        })
                        .accessDeniedHandler((request, response, accessDeniedException) -> {
                            response.setStatus(403);
                            response.setContentType("application/problem+json");
                            response.getWriter().write(
                                    "{\"type\":\"about:blank\",\"title\":\"Forbidden\",\"status\":403,\"code\":\"FORBIDDEN\"}");
                        }))
                .build();
    }
}
