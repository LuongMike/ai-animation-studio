package com.animationstudio.modules.authentication.repository;

import java.util.Optional;
import java.util.UUID;

import com.animationstudio.modules.authentication.domain.PasswordResetToken;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, UUID> {
    Optional<PasswordResetToken> findByTokenHash(String tokenHash);
    void deleteByUserId(UUID userId);
}
