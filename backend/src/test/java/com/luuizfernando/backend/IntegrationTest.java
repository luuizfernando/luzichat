package com.luuizfernando.backend;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import java.util.Arrays;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.jayway.jsonpath.JsonPath;

import jakarta.servlet.http.Cookie;

@SpringBootTest
@AutoConfigureMockMvc
@Import({ TestcontainersConfiguration.class, IntegrationTest.ClockConfig.class })
public abstract class IntegrationTest {

	public static final String USER1 = "user1@example.com";
	public static final String USER2 = "user2@example.com";

	@Autowired
	protected MockMvc mvc;

	@Autowired
	protected JdbcTemplate jdbc;

	@Autowired
	protected PasswordEncoder passwordEncoder;

	@Autowired
	protected MutableClock clock;

	@TestConfiguration(proxyBeanMethods = false)
	static class ClockConfig {

		@Bean
		@Primary
		MutableClock mutableClock() {
			return new MutableClock();
		}
	}

	@BeforeEach
	void resetState() {
		clock.reset();
		jdbc.update("DELETE FROM spring_session");
		jdbc.update("""
				UPDATE authorized_user SET password_hash = NULL, temporary_password_hash = NULL,
				temporary_password_created_at = NULL, email_confirmed = FALSE, active = TRUE,
				failed_login_attempts = 0, locked_until = NULL
				""");
	}

	protected void givenPassword(String email, String rawPassword) {
		jdbc.update("UPDATE authorized_user SET password_hash = ?, email_confirmed = TRUE WHERE email = ?",
				passwordEncoder.encode(rawPassword), email);
	}

	protected Cookie csrfCookie() throws Exception {
		MockHttpServletResponse response = mvc.perform(get("/api/auth/session")).andReturn().getResponse();
		return cookie(response, "XSRF-TOKEN").orElseThrow();
	}

	protected static Optional<Cookie> cookie(MockHttpServletResponse response, String name) {
		return Arrays.stream(response.getCookies()).filter(c -> c.getName().equals(name)).findFirst();
	}

	protected ResultActions postJson(String url, String json, Cookie... extraCookies) throws Exception {
		Cookie csrf = csrfCookie();
		Cookie[] cookies = Arrays.copyOf(extraCookies, extraCookies.length + 1);
		cookies[extraCookies.length] = csrf;
		MockHttpServletRequestBuilder request = post(url)
				.contentType(MediaType.APPLICATION_JSON)
				.content(json)
				.cookie(cookies)
				.header("X-XSRF-TOKEN", csrf.getValue());
		return mvc.perform(request);
	}

	protected ResultActions session(Cookie... cookies) throws Exception {
		MockHttpServletRequestBuilder request = get("/api/auth/session");
		if (cookies.length > 0) {
			request.cookie(cookies);
		}
		return mvc.perform(request);
	}

	protected ResultActions firstAccess(String email) throws Exception {
		return postJson("/api/auth/first-access", "{\"email\":\"" + email + "\"}");
	}

	protected String temporaryPasswordFor(String email) throws Exception {
		return JsonPath.read(firstAccess(email).andReturn().getResponse().getContentAsString(), "$.temporaryPassword");
	}

	protected ResultActions changePassword(String email, String temporaryPassword, String newPassword)
			throws Exception {
		return postJson("/api/auth/password", "{\"email\":\"" + email + "\",\"temporaryPassword\":\""
				+ temporaryPassword + "\",\"newPassword\":\"" + newPassword + "\"}");
	}

	protected ResultActions login(String email, String password, Cookie... cookies) throws Exception {
		return postJson("/api/auth/login", "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}",
				cookies);
	}

	protected ResultActions logout(Cookie... cookies) throws Exception {
		return postJson("/api/auth/logout", "{}", cookies);
	}

	protected Cookie loginAs(String email, String password) throws Exception {
		return cookie(login(email, password).andReturn().getResponse(), "LUZICHAT_SESSION").orElseThrow();
	}

	protected void deactivate(String email) {
		jdbc.update("UPDATE authorized_user SET active = FALSE WHERE email = ?", email);
	}

	protected Map<String, Object> userRow(String email) {
		return jdbc.queryForMap("SELECT * FROM authorized_user WHERE email = ?", email);
	}
}
