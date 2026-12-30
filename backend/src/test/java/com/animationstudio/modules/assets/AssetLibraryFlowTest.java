package com.animationstudio.modules.assets;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

import com.animationstudio.infrastructure.storage.LocalStorageAdapter;
import com.animationstudio.modules.assets.repository.AssetRepository;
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

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AssetLibraryFlowTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired UserRepository userRepository;
    @Autowired UserRoleRepository userRoleRepository;
    @Autowired AssetRepository assetRepository;
    @Autowired PasswordEncoder passwordEncoder;

    @Test
    void uploadPreviewOrganiseAndDeleteOwnAsset() throws Exception {
        String email = "asset-" + UUID.randomUUID() + "@example.com";
        User user = new User(UUID.randomUUID(), email, passwordEncoder.encode("Passw0rd!123"), "Asset User");
        userRepository.save(user);
        userRoleRepository.save(new UserRole(user.getId(), Rbac.ROLE_USER));
        String bearer = login(user);

        byte[] imageBytes = new byte[] {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};
        MockMultipartFile file = new MockMultipartFile(
                "file", "hero.png", MediaType.IMAGE_PNG_VALUE, imageBytes);

        MvcResult created = mvc.perform(multipart("/api/v1/assets")
                        .file(file)
                        .param("name", "Hero character")
                        .param("category", "CHARACTER")
                        .header("Authorization", "Bearer " + bearer))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.assetType").value("IMAGE"))
                .andExpect(jsonPath("$.category").value("CHARACTER"))
                .andExpect(jsonPath("$.sizeBytes").value(imageBytes.length))
                .andExpect(jsonPath("$.previewUrl").exists())
                .andReturn();
        JsonNode body = mapper.readTree(created.getResponse().getContentAsString());
        String id = body.get("id").asText();
        String previewUrl = body.get("previewUrl").asText();

        mvc.perform(get(previewUrl).header("Authorization", "Bearer " + bearer))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(content().bytes(imageBytes));

        mvc.perform(get("/api/v1/assets").param("keyword", "hero")
                        .header("Authorization", "Bearer " + bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].name").value("Hero character"));

        mvc.perform(get("/api/v1/assets/categories").header("Authorization", "Bearer " + bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].code").exists());

        mvc.perform(put("/api/v1/assets/" + id)
                        .header("Authorization", "Bearer " + bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Hero v2\",\"category\":\"PROP\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Hero v2"))
                .andExpect(jsonPath("$.category").value("PROP"));

        mvc.perform(get("/api/v1/assets").param("category", "PROP")
                        .header("Authorization", "Bearer " + bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        mvc.perform(delete("/api/v1/assets/" + id)
                        .header("Authorization", "Bearer " + bearer))
                .andExpect(status().isNoContent());
        assertThat(assetRepository.findById(UUID.fromString(id))).isEmpty();
        mvc.perform(get(previewUrl).header("Authorization", "Bearer " + bearer))
                .andExpect(status().isNotFound());
    }

    @Test
    void rejectsUnsupportedFileTypesAndCrossUserAccess() throws Exception {
        String emailA = "asset-a-" + UUID.randomUUID() + "@example.com";
        String emailB = "asset-b-" + UUID.randomUUID() + "@example.com";
        User a = new User(UUID.randomUUID(), emailA, passwordEncoder.encode("Passw0rd!123"), "User A");
        User b = new User(UUID.randomUUID(), emailB, passwordEncoder.encode("Passw0rd!123"), "User B");
        userRepository.save(a);
        userRepository.save(b);
        userRoleRepository.save(new UserRole(a.getId(), Rbac.ROLE_USER));
        userRoleRepository.save(new UserRole(b.getId(), Rbac.ROLE_USER));
        String bearerA = login(a);
        String bearerB = login(b);

        MockMultipartFile script = new MockMultipartFile(
                "file", "evil.sh", "application/x-sh", "echo hi".getBytes());
        mvc.perform(multipart("/api/v1/assets")
                        .file(script)
                        .param("name", "Bad")
                        .header("Authorization", "Bearer " + bearerA))
                .andExpect(status().isBadRequest());

        MockMultipartFile audio = new MockMultipartFile(
                "file", "voice.mp3", "audio/mpeg", new byte[] {1, 2, 3, 4});
        String id = mapper.readTree(mvc.perform(multipart("/api/v1/assets")
                        .file(audio)
                        .param("name", "Voice")
                        .param("category", "AUDIO")
                        .header("Authorization", "Bearer " + bearerA))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.assetType").value("AUDIO"))
                .andReturn().getResponse().getContentAsString()).get("id").asText();

        mvc.perform(get("/api/v1/assets/" + id + "/content")
                        .header("Authorization", "Bearer " + bearerB))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/v1/assets/" + id)
                        .header("Authorization", "Bearer " + bearerB))
                .andExpect(status().isNotFound());
    }

    @Test
    void localStorageAdapterRefusesAnythingOutsideDriveD() {
        assertThatThrownBy(() -> new LocalStorageAdapter("C:/Users/admin/assets"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("drive D:");
        assertThatThrownBy(() -> new LocalStorageAdapter("/relative/path"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("drive D:");

        Path testDir = Path.of("D:/LuongSolution/ai-animation-studio/backend/.data/assets-adapter-test");
        LocalStorageAdapter adapter = new LocalStorageAdapter(testDir.toString());
        adapter.store("user/key.txt", new byte[] {65, 66});
        assertThat(adapter.read("user/key.txt")).containsExactly(65, 66);
        adapter.delete("user/key.txt");
        assertThat(Files.exists(testDir.resolve("user/key.txt"))).isFalse();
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
