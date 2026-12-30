package com.animationstudio.modules.credentials;

import java.util.Map;
import java.util.UUID;

import com.animationstudio.modules.authentication.domain.User;
import com.animationstudio.modules.authentication.domain.UserRole;
import com.animationstudio.modules.authentication.repository.UserRepository;
import com.animationstudio.modules.authentication.repository.UserRoleRepository;
import com.animationstudio.modules.authentication.security.Rbac;
import com.animationstudio.modules.authentication.web.AuthController;
import com.animationstudio.modules.credentials.repository.CredentialProfileRepository;
import com.animationstudio.modules.credentials.security.GoogleAiByokClient;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CredentialProfileFlowTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired UserRepository userRepository;
    @Autowired UserRoleRepository userRoleRepository;
    @Autowired CredentialProfileRepository credentialRepository;
    @Autowired PasswordEncoder passwordEncoder;
    @MockBean GoogleAiByokClient googleClient;

    @Test
    void profilesAreEncryptedValidatedScopedAndNeverLeakRawSecret() throws Exception {
        String email = "byok-" + UUID.randomUUID() + "@example.com";
        User user = new User(UUID.randomUUID(), email, passwordEncoder.encode("Passw0rd!123"), "BYOK User");
        userRepository.save(user);
        userRoleRepository.save(new UserRole(user.getId(), Rbac.ROLE_USER));
        String bearer = login(user);

        String rawSecret = "AIzaSySUPERSECRETKEYVALUE1234567890";
        MvcResult created = mvc.perform(post("/api/v1/credentials")
                        .header("Authorization", "Bearer " + bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody("AI_STUDIO_KEY", rawSecret, null, null)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.capability").value("AI_STUDIO_KEY"))
                .andExpect(jsonPath("$.maskedSecret").value("****7890"))
                .andExpect(jsonPath("$.status").value("UNVERIFIED"))
                .andReturn();
        JsonNode body = mapper.readTree(created.getResponse().getContentAsString());
        String id = body.get("id").asText();
        assertThat(body.toString()).doesNotContain(rawSecret);

        var stored = credentialRepository.findById(UUID.fromString(id)).orElseThrow();
        assertThat(stored.getSecretCiphertext()).doesNotContain(rawSecret);
        assertThat(stored.getSecretIv()).isNotBlank();

        doNothing().when(googleClient).validate(eq("AI_STUDIO_KEY"), eq(rawSecret), isNull(), isNull());
        mvc.perform(post("/api/v1/credentials/" + id + "/validate")
                        .header("Authorization", "Bearer " + bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("VALID"));

        when(googleClient.capabilities(any())).thenReturn(java.util.List.of(new com.animationstudio.modules.credentials.dto.CredentialDtos.CapabilityResponse("AI_STUDIO_KEY", "Khóa Google AI Studio", "Mô tả", true)));
        when(googleClient.models(eq("AI_STUDIO_KEY"), eq(rawSecret), isNull(), isNull()))
                .thenReturn(java.util.List.of(new com.animationstudio.modules.credentials.dto.CredentialDtos
                        .ModelResponse("gemini-2.5-flash", "Gemini 2.5 Flash", "AI_STUDIO_KEY")));
        mvc.perform(get("/api/v1/credentials/" + id + "/models")
                        .header("Authorization", "Bearer " + bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value("gemini-2.5-flash"));

        doThrow(new IllegalStateException("GOOGLE_API_REJECTED:400"))
                .when(googleClient).validate(anyString(), anyString(), any(), any());
        mvc.perform(post("/api/v1/credentials/" + id + "/validate")
                        .header("Authorization", "Bearer " + bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("INVALID"));

        mvc.perform(put("/api/v1/credentials/" + id)
                        .header("Authorization", "Bearer " + bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody("AI_STUDIO_KEY", "AIzaSyROTATEDKEYVALUE9876543210", null, null)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UNVERIFIED"))
                .andExpect(jsonPath("$.maskedSecret").value("****3210"));

        mvc.perform(get("/api/v1/credentials/capabilities")
                        .header("Authorization", "Bearer " + bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].configured").value(true));

        mvc.perform(delete("/api/v1/credentials/" + id)
                        .header("Authorization", "Bearer " + bearer))
                .andExpect(status().isNoContent());
    }

    @Test
    void vertexRequiresProjectAndRegionAndCrossUserAccessIsDenied() throws Exception {
        String emailA = "byok-a-" + UUID.randomUUID() + "@example.com";
        String emailB = "byok-b-" + UUID.randomUUID() + "@example.com";
        User a = new User(UUID.randomUUID(), emailA, passwordEncoder.encode("Passw0rd!123"), "User A");
        User b = new User(UUID.randomUUID(), emailB, passwordEncoder.encode("Passw0rd!123"), "User B");
        userRepository.save(a);
        userRepository.save(b);
        userRoleRepository.save(new UserRole(a.getId(), Rbac.ROLE_USER));
        userRoleRepository.save(new UserRole(b.getId(), Rbac.ROLE_USER));
        String bearerA = login(a);
        String bearerB = login(b);

        mvc.perform(post("/api/v1/credentials")
                        .header("Authorization", "Bearer " + bearerA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody("GCP_VERTEX", "AIzaSyVERTEXKEY1234567890", null, null)))
                .andExpect(status().isBadRequest());

        String id = mapper.readTree(mvc.perform(post("/api/v1/credentials")
                        .header("Authorization", "Bearer " + bearerA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody("GCP_VERTEX", "AIzaSyVERTEXKEY1234567890", "my-gcp-project", "us-central1")))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asText();

        mvc.perform(get("/api/v1/credentials/" + id + "/models")
                        .header("Authorization", "Bearer " + bearerB))
                .andExpect(status().isNotFound());
    }

    private String login(User user) throws Exception {
        MvcResult result = mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + user.getEmail() + "\",\"password\":\"Passw0rd!123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return mapper.readTree(result.getResponse().getContentAsString()).get("accessToken").asText();
    }

    private String requestBody(String capability, String secret, String project, String region) throws Exception {
        return mapper.writeValueAsString(Map.of(
                "name", "Khóa thử nghiệm",
                "capability", capability,
                "secret", secret,
                "gcpProjectId", project == null ? "" : project,
                "gcpRegion", region == null ? "" : region));
    }
}
