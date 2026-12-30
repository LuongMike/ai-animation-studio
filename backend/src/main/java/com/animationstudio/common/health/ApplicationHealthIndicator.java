package com.animationstudio.common.health;

import java.time.Instant;
import java.util.Map;
import org.springframework.boot.actuate.health.Health;
import org.springframework.boot.actuate.health.HealthIndicator;
import org.springframework.stereotype.Component;

/**
 * Lightweight application-level health indicator confirming the JVM context is alive.
 * Database health is contributed by Spring Boot's built-in DbHealthIndicator.
 */
@Component("application")
public class ApplicationHealthIndicator implements HealthIndicator {

    @Override
    public Health health() {
        return Health.up()
                .withDetail("phase", "0")
                .withDetail("checkedAt", Instant.now().toString())
                .withDetail("components", Map.of("database", "configured", "redis", "optional"))
                .build();
    }
}
