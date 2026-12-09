package com.luuizfernando.backend.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.ResultActions;

import com.luuizfernando.backend.IntegrationTest;

class SecurityConfigIT extends IntegrationTest {

	private ResultActions protectedApiWithoutSession() throws Exception {
		return mvc.perform(get("/api/anything"));
	}

	private MockHttpServletResponse anonymousSessionResponse() throws Exception {
		return session().andReturn().getResponse();
	}

	@Test
	void protectedApiWithoutSessionReturnsUnauthorized() throws Exception {
		protectedApiWithoutSession().andExpect(status().isUnauthorized());
	}

	@Test
	void protectedApiWithoutSessionAnswersWithJson() throws Exception {
		protectedApiWithoutSession().andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON));
	}

	@Test
	void protectedApiWithoutSessionReturnsUnauthenticatedCode() throws Exception {
		protectedApiWithoutSession().andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
	}

	@Test
	void sessionEndpointWithoutSessionReturnsUnauthorized() throws Exception {
		session().andExpect(status().isUnauthorized());
	}

	@Test
	void sessionEndpointWithoutSessionReturnsUnauthenticatedCode() throws Exception {
		session().andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
	}

	@Test
	void sessionEndpointEmitsTheCsrfCookie() throws Exception {
		assertThat(cookie(anonymousSessionResponse(), "XSRF-TOKEN")).isPresent();
	}

	@Test
	void sessionEndpointDoesNotCreateASession() throws Exception {
		assertThat(cookie(anonymousSessionResponse(), "LUZICHAT_SESSION")).isEmpty();
	}

	@Test
	void postWithoutCsrfHeaderIsForbidden() throws Exception {
		mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
				.content("{\"email\":\"user1@example.com\",\"password\":\"x\"}"))
				.andExpect(status().isForbidden());
	}

	@Test
	void loginIsReachableWithCsrf() throws Exception {
		login(USER1, "wrong-pass").andExpect(status().isUnauthorized());
	}

	@Test
	void loginAnswersWithItsOwnErrorCode() throws Exception {
		login(USER1, "wrong-pass").andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
	}

	@Test
	void firstAccessIsReachableWithCsrf() throws Exception {
		postJson("/api/auth/first-access", "{\"email\":\"\"}").andExpect(status().isBadRequest());
	}

	@Test
	void passwordChangeIsReachableWithCsrf() throws Exception {
		postJson("/api/auth/password", "{}").andExpect(status().isBadRequest());
	}

	@Test
	void healthIsAvailableInternally() throws Exception {
		mvc.perform(get("/actuator/health")).andExpect(status().isOk());
	}
}
