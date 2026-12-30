package com.animationstudio.modules.authentication;

import java.util.UUID;

import com.animationstudio.modules.authentication.domain.User;
import com.animationstudio.modules.authentication.domain.UserRole;
import com.animationstudio.modules.authentication.repository.RefreshTokenRepository;
import com.animationstudio.modules.authentication.repository.UserRepository;
import com.animationstudio.modules.authentication.repository.UserRoleRepository;
import com.animationstudio.modules.authentication.security.Rbac;
import com.animationstudio.modules.authentication.web.AuthController;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthFlowIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired UserRepository userRepository;
    @Autowired UserRoleRepository userRoleRepository;
    @Autowired RefreshTokenRepository refreshTokenRepository;
    @Autowired PasswordEncoder passwordEncoder;

    @Test
    void registerLoginRefreshAndProfile() throws Exception {
        String email = "flow-" + UUID.randomUUID() + "@example.com";
        mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"Passw0rd!123\",\"displayName\":\"Flow User\",\"jobTitle\":\"Animator\",\"locale\":\"vi\",\"accountType\":\"USER\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.roles[0]").value("USER"));

        MvcResult login = mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"Passw0rd!123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.user.roles[0]").value("USER"))
                .andReturn();

        JsonNode body = mapper.readTree(login.getResponse().getContentAsString());
        String accessToken = body.get("accessToken").asText();
        Cookie refreshCookie = login.getResponse().getCookie(AuthController.REFRESH_COOKIE);
        assertThat(refreshCookie).isNotNull();
        assertThat(refreshCookie.isHttpOnly()).isTrue();

        mvc.perform(get("/api/v1/users/me")
                        .header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email));

        MvcResult refreshed = mvc.perform(post("/api/v1/auth/refresh").cookie(refreshCookie))
                .andExpect(status().isOk())
                .andReturn();
        Cookie newCookie = refreshed.getResponse().getCookie(AuthController.REFRESH_COOKIE);
        assertThat(newCookie).isNotNull();
        assertThat(newCookie.getValue()).isNotEqualTo(refreshCookie.getValue());

        // Reuse of rotated token must be rejected and revoke the entire chain,
        // including the child token just issued.
        mvc.perform(post("/api/v1/auth/refresh").cookie(refreshCookie))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/auth/refresh").cookie(newCookie))
                .andExpect(status().isUnauthorized());

        // A fresh login issues a new chain that can be logged out cleanly.
        MvcResult relogin = mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"Passw0rd!123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        Cookie freshCookie = relogin.getResponse().getCookie(AuthController.REFRESH_COOKIE);
        assertThat(freshCookie).isNotNull();
        mvc.perform(post("/api/v1/auth/logout").cookie(freshCookie))
                .andExpect(status().isNoContent());
    }

    @Test
    void suspendedUserIsBlockedImmediatelyAndNoLongerHasAdminAccess() throws Exception {
        User admin = createUser("admin-" + UUID.randomUUID() + "@example.com", Rbac.ROLE_ADMIN);
        User target = createUser("target-" + UUID.randomUUID() + "@example.com", Rbac.ROLE_USER);

        String adminToken = login(admin.getEmail());
        mvc.perform(get("/api/v1/admin/users").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        String userToken = login(target.getEmail());
        mvc.perform(get("/api/v1/admin/users").header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());

        mvc.perform(post("/api/v1/admin/users/" + target.getId() + "/suspend")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());

        // Same still-unexpired JWT must fail immediately because status is checked in DB.
        mvc.perform(get("/api/v1/users/me").header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + target.getEmail() + "\",\"password\":\"Passw0rd!123\"}"))
                .andExpect(status().isForbidden());
        assertThat(refreshTokenRepository.findByUserId(target.getId()))
                .allSatisfy(token -> assertThat(token.getRevokedAt()).isNotNull());

        mvc.perform(post("/api/v1/admin/users/" + target.getId() + "/reactivate")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/users/me").header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk());
    }

    @Test
    void roleChangeTakesEffectOnExistingAccessToken() throws Exception {
        User admin = createUser("admin2-" + UUID.randomUUID() + "@example.com", Rbac.ROLE_ADMIN);
        User target = createUser("target2-" + UUID.randomUUID() + "@example.com", Rbac.ROLE_USER);
        String adminToken = login(admin.getEmail());
        String userToken = login(target.getEmail());

        mvc.perform(put("/api/v1/admin/users/" + target.getId() + "/roles")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"roles\":[\"PROVIDER\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.roles[0]").value("PROVIDER"));

        mvc.perform(get("/api/v1/admin/users").header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/users/me").header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk());
    }

    @Test
    void protectedEndpointsDenyAnonymousAccess() throws Exception {
        mvc.perform(get("/api/v1/users/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/admin/users")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/system/health")).andExpect(status().isOk());
    }

    private User createUser(String email, String role) {
        User user = new User(UUID.randomUUID(), email, passwordEncoder.encode("Passw0rd!123"), "Test User");
        userRepository.save(user);
        userRoleRepository.save(new UserRole(user.getId(), role));
        return user;
    }

    private String login(String email) throws Exception {
        MvcResult result = mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"Passw0rd!123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return mapper.readTree(result.getResponse().getContentAsString()).get("accessToken").asText();
    }
}
