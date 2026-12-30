package com.animationstudio.modules.authentication.security;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.UUID;

import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Service;

/**
 * Issues and verifies short-lived access JWTs. Roles and permissions are intentionally
 * NOT embedded in the token so role changes and suspensions take effect immediately.
 */
@Service
public class JwtService {

    private final JwtEncoder jwtEncoder;
    private final NimbusJwtDecoder jwtDecoder;
    private final String issuer;
    private final long accessTtlSeconds;

    public JwtService(
            JwtEncoder jwtEncoder,
            @Value("${app.security.jwt.secret}") String secret,
            @Value("${app.security.jwt.issuer}") String issuer,
            @Value("${app.security.jwt.access-ttl-seconds}") long accessTtlSeconds) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException(
                    "app.security.jwt.secret (JWT_SECRET) must be configured with at least 32 bytes");
        }
        this.jwtEncoder = jwtEncoder;
        this.jwtDecoder = NimbusJwtDecoder.withSecretKey(
                new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"))
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
        this.issuer = issuer;
        this.accessTtlSeconds = accessTtlSeconds;
    }

    public String issueAccessToken(UUID userId) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(issuer)
                .subject(userId.toString())
                .id(UUID.randomUUID().toString())
                .issuedAt(now)
                .expiresAt(now.plusSeconds(accessTtlSeconds))
                .claim("typ", "access")
                .build();
        return jwtEncoder.encode(JwtEncoderParameters.from(
                org.springframework.security.oauth2.jwt.JwsHeader.with(
                        org.springframework.security.oauth2.jose.jws.MacAlgorithm.HS256)
                        .keyId("animation-studio-hs256")
                        .build(),
                claims)).getTokenValue();
    }

    public UUID verifyAccessToken(String token) {
        try {
            Jwt jwt = jwtDecoder.decode(token);
            if (!issuer.equals(jwt.getIssuer() != null ? jwt.getIssuer().toString() : null)
                    || !"access".equals(jwt.getClaimAsString("typ"))) {
                throw new JwtException("Invalid token issuer or type");
            }
            return UUID.fromString(jwt.getSubject());
        } catch (JwtException | IllegalArgumentException ex) {
            throw new InvalidTokenException("Invalid or expired access token", ex);
        }
    }

    public long getAccessTtlSeconds() {
        return accessTtlSeconds;
    }

    public static final class InvalidTokenException extends RuntimeException {
        public InvalidTokenException(String message, Throwable cause) {
            super(message, cause);
        }
    }
}
