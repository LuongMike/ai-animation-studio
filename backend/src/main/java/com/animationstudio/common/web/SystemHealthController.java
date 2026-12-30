package com.animationstudio.common.web;

import java.time.Instant;
import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Public system health endpoint used by Compose/CI health checks.
 * Detailed component health remains on /actuator/health.
 */
@RestController
@RequestMapping(path = "/api/v1/system", produces = MediaType.APPLICATION_JSON_VALUE)
public class SystemHealthController {

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of(
                "status", "UP",
                "service", "animation-studio-backend",
                "phase", "0",
                "timestamp", Instant.now().toString());
    }
}
