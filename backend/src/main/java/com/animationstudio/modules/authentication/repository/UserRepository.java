package com.animationstudio.modules.authentication.repository;

import java.util.Optional;
import java.util.UUID;

import com.animationstudio.modules.authentication.domain.User;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);

    /**
     * Server-side filtering for the admin user table. Role filtering matches any
     * assigned role; sorting is applied by Spring Data on the pageable's entity properties.
     */
    @Query("""
            SELECT u FROM User u
            WHERE (:keyword IS NULL OR :keyword = ''
                OR LOWER(u.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(u.displayName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(COALESCE(u.organization, '')) LIKE LOWER(CONCAT('%', :keyword, '%')))
              AND (:status IS NULL OR :status = '' OR u.status = :status)
              AND (:role IS NULL OR :role = '' OR EXISTS (
                  SELECT 1 FROM UserRole ur WHERE ur.userId = u.id AND ur.role = :role))
            """)
    Page<User> searchUsers(
            @Param("keyword") String keyword,
            @Param("status") String status,
            @Param("role") String role,
            Pageable pageable);
}
