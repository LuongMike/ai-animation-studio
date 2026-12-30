package com.animationstudio.modules.authentication.security;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.animationstudio.modules.authentication.domain.RefreshToken;
import com.animationstudio.modules.authentication.domain.User;
import com.animationstudio.modules.authentication.repository.RefreshTokenRepository;
import com.animationstudio.modules.authentication.repository.UserRepository;

import jakarta.persistence.EntityManager;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Issues, rotates and revokes hashed opaque refresh tokens. */
@Service
public class RefreshTokenService {

    private final RefreshTokenRepository refreshTokenRepository;
    private final UserRepository userRepository;
    private final EntityManager entityManager;
    private final long refreshTtlSeconds;

    public RefreshTokenService(
            RefreshTokenRepository refreshTokenRepository,
            UserRepository userRepository,
            EntityManager entityManager,
            @Value("${app.security.jwt.refresh-ttl-seconds}") long refreshTtlSeconds) {
        this.refreshTokenRepository = refreshTokenRepository;
        this.userRepository = userRepository;
        this.entityManager = entityManager;
        this.refreshTtlSeconds = refreshTtlSeconds;
    }

    @Transactional
    public String issue(UUID userId) {
        String raw = UUID.randomUUID().toString() + UUID.randomUUID().toString();
        RefreshToken token = new RefreshToken(
                UUID.randomUUID(), userId, TokenHasher.sha256(raw),
                Instant.now().plusSeconds(refreshTtlSeconds));
        refreshTokenRepository.save(token);
        return raw;
    }

    /**
     * Rotates a refresh token. Reuse of an already-rotated/revoked token revokes
     * every token in the user's chain (theft detection).
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW, noRollbackFor = InvalidRefreshException.class)
    public RotationResult rotate(String rawToken) {
        RefreshToken token = refreshTokenRepository.findByTokenHash(TokenHasher.sha256(rawToken))
                .orElseThrow(() -> new InvalidRefreshException("Unknown refresh token"));
        Instant now = Instant.now();
        if (token.getRevokedAt() != null || token.getReplacedBy() != null) {
            revokeAllForUser(token.getUserId());
            entityManager.flush();
            throw new InvalidRefreshException("Refresh token reuse detected");
        }
        if (!token.isUsable(now)) {
            throw new InvalidRefreshException("Refresh token expired");
        }
        User user = userRepository.findById(token.getUserId())
                .orElseThrow(() -> new InvalidRefreshException("User not found"));
        if (!user.isActive()) {
            revokeAllForUser(user.getId());
            entityManager.flush();
            throw new InvalidRefreshException("Account is suspended");
        }
        String replacementRaw = issue(user.getId());
        RefreshToken replacement = refreshTokenRepository.findByTokenHash(TokenHasher.sha256(replacementRaw))
                .orElseThrow();
        token.revoke(now);
        token.setReplacedBy(replacement.getId());
        refreshTokenRepository.save(token);
        entityManager.flush();
        return new RotationResult(user.getId(), replacementRaw);
    }

    @Transactional
    public void revoke(String rawToken) {
        refreshTokenRepository.findByTokenHash(TokenHasher.sha256(rawToken))
                .ifPresent(token -> {
                    token.revoke();
                    refreshTokenRepository.save(token);
                });
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void revokeAllForUser(UUID userId) {
        refreshTokenRepository.revokeAllActiveForUser(userId, Instant.now());
    }

    public long getRefreshTtlSeconds() {
        return refreshTtlSeconds;
    }

    public record RotationResult(UUID userId, String newRawToken) {
    }

    public static final class InvalidRefreshException extends RuntimeException {
        public InvalidRefreshException(String message) {
            super(message);
        }
    }
}
