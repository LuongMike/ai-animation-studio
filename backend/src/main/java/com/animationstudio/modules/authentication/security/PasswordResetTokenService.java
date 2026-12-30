package com.animationstudio.modules.authentication.security;

import java.time.Instant;
import java.util.UUID;

import com.animationstudio.modules.authentication.domain.PasswordResetToken;
import com.animationstudio.modules.authentication.repository.PasswordResetTokenRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Single-use, 15-minute password reset tokens stored as SHA-256 hashes. */
@Service
public class PasswordResetTokenService {

    private static final long TTL_SECONDS = 900;

    private final PasswordResetTokenRepository repository;

    public PasswordResetTokenService(PasswordResetTokenRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public String issue(UUID userId) {
        String raw = UUID.randomUUID().toString() + UUID.randomUUID().toString();
        repository.save(new PasswordResetToken(
                UUID.randomUUID(), userId, TokenHasher.sha256(raw),
                Instant.now().plusSeconds(TTL_SECONDS)));
        return raw;
    }

    @Transactional
    public UUID consume(String rawToken) {
        PasswordResetToken token = repository.findByTokenHash(TokenHasher.sha256(rawToken))
                .orElseThrow(() -> new IllegalArgumentException("Invalid reset token"));
        if (!token.isUsable(Instant.now())) {
            throw new IllegalArgumentException("Invalid or expired reset token");
        }
        token.markUsed();
        repository.save(token);
        return token.getUserId();
    }
}
