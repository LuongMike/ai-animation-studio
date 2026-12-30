package com.animationstudio.modules.credentials.security;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Map;

import com.animationstudio.modules.credentials.dto.CredentialDtos.CapabilityResponse;
import com.animationstudio.modules.credentials.dto.CredentialDtos.ModelResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * Isolated Google AI BYOK client used only for live credential validation and model discovery.
 * No platform API key exists: every request carries the authenticated user's own credential.
 */
@Component
public class GoogleAiByokClient {

    private static final Duration TIMEOUT = Duration.ofSeconds(8);
    private static final String AI_STUDIO_BASE = "https://generativelanguage.googleapis.com/v1beta";
    private static final String VERTEX_BASE = "https://{region}-aiplatform.googleapis.com/v1/projects/{project}/locations/{region}";

    private final RestClient restClient;

    public GoogleAiByokClient() {
        this.restClient = RestClient.builder()
                .requestFactory(new org.springframework.http.client.JdkClientHttpRequestFactory(
                        java.net.http.HttpClient.newBuilder().connectTimeout(TIMEOUT).build()))
                .build();
    }

    public List<CapabilityResponse> capabilities(java.util.Set<String> configured) {
        return List.of(
                new CapabilityResponse("AI_STUDIO_KEY", "Khóa Google AI Studio",
                        "Dùng cho Gemini (kịch bản, phân cảnh, khung hình, lời thoại).",
                        configured.contains("AI_STUDIO_KEY")),
                new CapabilityResponse("GCP_VERTEX", "Dự án Google Cloud / Vertex AI",
                        "Dùng cho Veo (tạo video) với project, region và khóa API có quyền Vertex AI.",
                        configured.contains("GCP_VERTEX")));
    }

    public List<ModelResponse> models(String capability, String secret, String projectId, String region) {
        if ("AI_STUDIO_KEY".equals(capability)) {
            Map<String, Object> body = get(AI_STUDIO_BASE + "/models?key=" + urlEncode(secret), Map.class);
            Object models = body == null ? null : body.get("models");
            if (!(models instanceof List<?> list)) {
                return List.of();
            }
            return list.stream()
                    .filter(item -> item instanceof Map)
                    .map(item -> (Map<String, Object>) item)
                    .filter(map -> supportedAiStudioModel(String.valueOf(map.get("name"))))
                    .map(map -> {
                        String name = String.valueOf(map.get("name"));
                        String id = name.startsWith("models/") ? name.substring("models/".length()) : name;
                        return new ModelResponse(id, String.valueOf(map.getOrDefault("displayName", id)),
                                "AI_STUDIO_KEY");
                    })
                    .toList();
        }
        if ("GCP_VERTEX".equals(capability)) {
            requireVertexFields(projectId, region);
            String url = VERTEX_BASE
                    .replace("{region}", urlEncode(region))
                    .replace("{project}", urlEncode(projectId))
                    + "/publishers/google/models?key=" + urlEncode(secret)
                    + "&pageSize=100";
            Map<String, Object> body = get(url, Map.class);
            Object models = body == null ? null : body.get("publisherModels");
            if (!(models instanceof List<?> list)) {
                return List.of();
            }
            return list.stream()
                    .filter(item -> item instanceof Map)
                    .map(item -> (Map<String, Object>) item)
                    .map(map -> {
                        String name = String.valueOf(map.getOrDefault("name", ""));
                        String id = name.contains("/models/")
                                ? name.substring(name.lastIndexOf("/models/") + "/models/".length())
                                : name;
                        return new ModelResponse(id, String.valueOf(map.getOrDefault("displayName", id)),
                                "GCP_VERTEX");
                    })
                    .toList();
        }
        throw new IllegalArgumentException("UNSUPPORTED_CAPABILITY");
    }

    /** Validates a user's key with a minimal live call; never logs or returns the key. */
    public void validate(String capability, String secret, String projectId, String region) {
        if ("AI_STUDIO_KEY".equals(capability)) {
            get(AI_STUDIO_BASE + "/models?key=" + urlEncode(secret) + "&pageSize=1", Map.class);
            return;
        }
        if ("GCP_VERTEX".equals(capability)) {
            requireVertexFields(projectId, region);
            String url = VERTEX_BASE
                    .replace("{region}", urlEncode(region))
                    .replace("{project}", urlEncode(projectId))
                    + "/publishers/google/models?key=" + urlEncode(secret)
                    + "&pageSize=1";
            get(url, Map.class);
            return;
        }
        throw new IllegalArgumentException("UNSUPPORTED_CAPABILITY");
    }

    private void requireVertexFields(String projectId, String region) {
        if (projectId == null || projectId.isBlank() || region == null || region.isBlank()) {
            throw new IllegalArgumentException("VERTEX_FIELDS_REQUIRED");
        }
    }

    private <T> T get(String url, Class<T> responseType) {
        return restClient.get()
                .uri(url)
                .retrieve()
                .onStatus(status -> status.is4xxClientError() || status.is5xxServerError(),
                        (request, response) -> {
                            throw new IllegalStateException("GOOGLE_API_REJECTED:" + response.getStatusCode().value());
                        })
                .body(responseType);
    }

    private boolean supportedAiStudioModel(String name) {
        return name.startsWith("models/gemini-") || name.startsWith("models/imagen-")
                || name.startsWith("models/veo-") || name.startsWith("models/chirp-");
    }

    private String urlEncode(String value) {
        return java.net.URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
