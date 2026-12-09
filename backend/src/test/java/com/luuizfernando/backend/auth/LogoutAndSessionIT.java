package com.luuizfernando.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.session.jdbc.JdbcIndexedSessionRepository;
import org.springframework.test.web.servlet.ResultActions;

import com.luuizfernando.backend.IntegrationTest;

import jakarta.servlet.http.Cookie;

class LogoutAndSessionIT extends IntegrationTest {

	private static final String PASSWORD = "senha-correta";

	@Autowired
	private JdbcIndexedSessionRepository sessions;

	private Cookie session;

	private void logIn() throws Exception {
		givenPassword(USER1, PASSWORD);
		session = loginAs(USER1, PASSWORD);
	}

	private Number storedSessionColumn(String column) {
		return jdbc.queryForObject("SELECT " + column + " FROM spring_session WHERE principal_name = ?",
				Number.class, USER1);
	}

	private int storedSessionCount() {
		return jdbc.queryForObject("SELECT count(*) FROM spring_session", Integer.class);
	}

	@Nested
	class StoredSession {

		@BeforeEach
		void logInFirst() throws Exception {
			logIn();
		}

		@Test
		void hasNoInactivityTimeout() {
			assertThat(storedSessionColumn("max_inactive_interval").intValue()).isNegative();
		}

		@Test
		void neverExpires() {
			assertThat(storedSessionColumn("expiry_time").longValue()).isEqualTo(Long.MAX_VALUE);
		}

		@Test
		void survivesExpiredSessionCleanup() {
			sessions.cleanUpExpiredSessions();

			assertThat(storedSessionCount()).isEqualTo(1);
		}

		@Test
		void stillAuthenticatesAfterExpiredSessionCleanup() throws Exception {
			sessions.cleanUpExpiredSessions();

			session(session).andExpect(status().isOk());
		}

		@Test
		void stillReturnsTheUserAfterExpiredSessionCleanup() throws Exception {
			sessions.cleanUpExpiredSessions();

			session(session).andExpect(jsonPath("$.email").value(USER1));
		}
	}

	@Nested
	class Logout {

		private ResultActions result;

		@BeforeEach
		void logInAndOut() throws Exception {
			logIn();
			result = logout(session);
		}

		private Cookie returnedSessionCookie() {
			return cookie(result.andReturn().getResponse(), "LUZICHAT_SESSION").orElseThrow();
		}

		@Test
		void returnsNoContent() throws Exception {
			result.andExpect(status().isNoContent());
		}

		@Test
		void expiresTheSessionCookie() {
			assertThat(returnedSessionCookie().getMaxAge()).isZero();
		}

		@Test
		void clearsTheSessionCookieValue() {
			assertThat(returnedSessionCookie().getValue()).isEmpty();
		}

		@Test
		void deletesTheStoredSession() {
			assertThat(storedSessionCount()).isZero();
		}

		@Test
		void previousCookieNoLongerAuthenticates() throws Exception {
			session(session).andExpect(status().isUnauthorized());
		}

		@Test
		void previousCookieReturnsUnauthenticatedCode() throws Exception {
			session(session).andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
		}
	}

	@Test
	void logoutWithoutSessionReturnsUnauthorized() throws Exception {
		logout().andExpect(status().isUnauthorized());
	}

	@Test
	void logoutWithoutSessionReturnsUnauthenticatedCode() throws Exception {
		logout().andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
	}
}
