package com.animationstudio.modules.authentication.security;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/**
 * In-memory sliding-window limiter for unauthenticated auth endpoints.
 * Protects BCrypt from brute-force attempts in a single-node modular monolith.
 */
@Service
public class AuthRateLimiter {

    private final int maxAttempts;
    private final Duration window;
    private final Map<String, List<Instant>> attempts = new ConcurrentHashMap<>();

    public AuthRateLimiter(
            @Value("${app.security.rate-limit.max-attempts:10}") int maxAttempts,
            @Value("${app.security.rate-limit.window-seconds:300}") long windowSeconds) {
        this.maxAttempts = Math.max(1, maxAttempts);
        this.window = Duration.ofSeconds(Math.max(1, windowSeconds));
    }

    public void check(String action, String ip, String email) {
        Instant now = Instant.now();
        String key = action + "|" + normalize(ip) + "|" + normalize(email);
        synchronized (attempts) {
            List<Instant> hits = attempts.computeIfAbsent(key, ignored -> new ArrayList<>());
            hits.removeIf(at -> !at.isAfter(now.minus(window)));
            if (hits.size() >= maxAttempts) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMITED");
            }
            hits.add(now);
            if (attempts.size() > 10_000) {
                attempts.entrySet().removeIf(entry -> entry.getValue().isEmpty()
                        || !entry.getValue().get(entry.getValue().size() - 1).isAfter(now.minus(window)));
            }
        }
    }

    private String normalize(String value) {
        return value == null ? "unknown" : value.trim().toLowerCase(Locale.ROOT);
    }
}
