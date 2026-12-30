package com.animationstudio.modules.credentials.repository;

import java.util.List;
import java.util.UUID;

import com.animationstudio.modules.credentials.domain.CredentialProfile;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CredentialProfileRepository extends JpaRepository<CredentialProfile, UUID> {

    List<CredentialProfile> findByUserIdOrderByCreatedAtDesc(UUID userId);

    List<CredentialProfile> findByUserIdAndCapabilityOrderByCreatedAtDesc(UUID userId, String capability);
}
