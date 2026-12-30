package com.animationstudio.modules.projects;

import java.util.List;
import java.util.UUID;

import com.animationstudio.modules.authentication.domain.User;
import com.animationstudio.modules.authentication.domain.UserRole;
import com.animationstudio.modules.authentication.repository.UserRepository;
import com.animationstudio.modules.authentication.repository.UserRoleRepository;
import com.animationstudio.modules.authentication.security.Rbac;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ProjectLibraryFlowTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired UserRepository userRepository;
    @Autowired UserRoleRepository userRoleRepository;
    @Autowired PasswordEncoder passwordEncoder;

    @Test
    void createListUpdateAndDeleteProjectWithOwnAssets() throws Exception {
        String email = "project-" + UUID.randomUUID() + "@example.com";
        User user = new User(UUID.randomUUID(), email, passwordEncoder.encode("Passw0rd!123"), "Project User");
        userRepository.save(user);
        userRoleRepository.save(new UserRole(user.getId(), Rbac.ROLE_USER));
        String bearer = login(user);

        String assetId = uploadAsset(bearer, "hero.png", MediaType.IMAGE_PNG_VALUE, "CHARACTER");
        String audioId = uploadAsset(bearer, "voice.mp3", "audio/mpeg", "AUDIO");

        String payload = """
                {
                  "title": "Neon city teaser",
                  "storyDescription": "A courier races through a neon city at dusk.",
                  "durationSeconds": 20,
                  "aspectRatio": "16:9",
                  "assetIds": ["%s", "%s"]
                }
                """.formatted(assetId, audioId);

        MvcResult created = mvc.perform(post("/api/v1/projects")
                        .header("Authorization", "Bearer " + bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Neon city teaser"))
                .andExpect(jsonPath("$.durationSeconds").value(20))
                .andExpect(jsonPath("$.aspectRatio").value("16:9"))
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.assets.length()").value(2))
                .andReturn();
        String id = mapper.readTree(created.getResponse().getContentAsString()).get("id").asText();

        mvc.perform(get("/api/v1/projects").param("keyword", "neon")
                        .header("Authorization", "Bearer " + bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].title").value("Neon city teaser"));

        mvc.perform(get("/api/v1/projects/" + id).header("Authorization", "Bearer " + bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.assets[0].previewUrl").exists());

        mvc.perform(get("/api/v1/projects/aspect-ratios").header("Authorization", "Bearer " + bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].code").value("16:9"));

        String updated = """
                {
                  "title": "Neon city teaser v2",
                  "storyDescription": "A courier races through a neon city in the rain.",
                  "durationSeconds": 30,
                  "aspectRatio": "9:16",
                  "assetIds": ["%s"]
                }
                """.formatted(assetId);
        mvc.perform(put("/api/v1/projects/" + id)
                        .header("Authorization", "Bearer " + bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updated))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Neon city teaser v2"))
                .andExpect(jsonPath("$.durationSeconds").value(30))
                .andExpect(jsonPath("$.aspectRatio").value("9:16"))
                .andExpect(jsonPath("$.assets.length()").value(1));

        mvc.perform(delete("/api/v1/projects/" + id)
                        .header("Authorization", "Bearer " + bearer))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/projects/" + id).header("Authorization", "Bearer " + bearer))
                .andExpect(status().isNotFound());
    }

    @Test
    void rejectsInvalidInputAndForeignAssets() throws Exception {
        String emailA = "project-a-" + UUID.randomUUID() + "@example.com";
        String emailB = "project-b-" + UUID.randomUUID() + "@example.com";
        User a = new User(UUID.randomUUID(), emailA, passwordEncoder.encode("Passw0rd!123"), "User A");
        User b = new User(UUID.randomUUID(), emailB, passwordEncoder.encode("Passw0rd!123"), "User B");
        userRepository.save(a);
        userRepository.save(b);
        userRoleRepository.save(new UserRole(a.getId(), Rbac.ROLE_USER));
        userRoleRepository.save(new UserRole(b.getId(), Rbac.ROLE_USER));
        String bearerA = login(a);
        String bearerB = login(b);

        String assetA = uploadAsset(bearerA, "hero.png", MediaType.IMAGE_PNG_VALUE, "CHARACTER");

        // Title, description, duration < 15, unsupported aspect, empty assets
        mvc.perform(post("/api/v1/projects")
                        .header("Authorization", "Bearer " + bearerA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"","storyDescription":"","durationSeconds":10,"aspectRatio":"3:2","assetIds":[]}
                                """))
                .andExpect(status().isBadRequest());

        // Asset owned by someone else
        mvc.perform(post("/api/v1/projects")
                        .header("Authorization", "Bearer " + bearerB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Theft","storyDescription":"Steal asset","durationSeconds":15,
                                 "aspectRatio":"16:9","assetIds":["%s"]}
                                """.formatted(assetA)))
                .andExpect(status().isBadRequest());

        // Nonexistent asset
        mvc.perform(post("/api/v1/projects")
                        .header("Authorization", "Bearer " + bearerA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Ghost","storyDescription":"Missing asset","durationSeconds":15,
                                 "aspectRatio":"16:9","assetIds":["%s"]}
                                """.formatted(UUID.randomUUID())))
                .andExpect(status().isBadRequest());
    }

    private String uploadAsset(String bearer, String fileName, String contentType, String category) throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file", fileName, contentType, new byte[] {1, 2, 3, 4});
        MvcResult result = mvc.perform(multipart("/api/v1/assets")
                        .file(file)
                        .param("name", fileName)
                        .param("category", category)
                        .header("Authorization", "Bearer " + bearer))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode body = mapper.readTree(result.getResponse().getContentAsString());
        return body.get("id").asText();
    }

    private String login(User user) throws Exception {
        MvcResult result = mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + user.getEmail() + "\",\"password\":\"Passw0rd!123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return mapper.readTree(result.getResponse().getContentAsString()).get("accessToken").asText();
    }
}
