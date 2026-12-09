package com.luuizfernando.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.test.web.servlet.ResultActions;

import com.luuizfernando.backend.IntegrationTest;

import jakarta.servlet.http.Cookie;

class LoginIT extends IntegrationTest {

	private static final String PASSWORD = "senha-correta";
	private static final String WRONG_PASSWORD = "senha-errada";

	@Nested
	class CorrectCredentials {

		private ResultActions result;

		@BeforeEach
		void logIn() throws Exception {
			givenPassword(USER1, PASSWORD);
			result = login(USER1, PASSWORD);
		}

		private Cookie sessionCookie() {
			return cookie(result.andReturn().getResponse(), "LUZICHAT_SESSION").orElseThrow();
		}

		@Test
		void returnsOk() throws Exception {
			result.andExpect(status().isOk());
		}

		@Test
		void returnsTheEmail() throws Exception {
			result.andExpect(jsonPath("$.email").value(USER1));
		}

		@Test
		void returnsTheDisplayName() throws Exception {
			result.andExpect(jsonPath("$.displayName").value("User1"));
		}

		@Test
		void returnsTheHandle() throws Exception {
			result.andExpect(jsonPath("$.handle").value("@user1"));
		}

		@Test
		void returnsTheInitials() throws Exception {
			result.andExpect(jsonPath("$.initials").value("US"));
		}

		@Test
		void issuesAnHttpOnlySessionCookie() {
			assertThat(sessionCookie().isHttpOnly()).isTrue();
		}

		@Test
		void sessionCookieAuthenticatesTheSessionEndpoint() throws Exception {
			session(sessionCookie()).andExpect(status().isOk());
		}

		@Test
		void sessionEndpointReturnsTheLoggedUser() throws Exception {
			session(sessionCookie()).andExpect(jsonPath("$.email").value(USER1));
		}
	}

	@Test
	void loginRenewsTheSessionId() throws Exception {
		givenPassword(USER1, PASSWORD);
		Cookie first = loginAs(USER1, PASSWORD);

		Cookie second = cookie(login(USER1, PASSWORD, first).andReturn().getResponse(), "LUZICHAT_SESSION")
				.orElseThrow();

		assertThat(second.getValue()).isNotEqualTo(first.getValue());
	}

	@Test
	void emailWithSpacesAndUppercaseIsRecognized() throws Exception {
		givenPassword(USER1, PASSWORD);

		login("  USER1@Example.com ", PASSWORD).andExpect(status().isOk());
	}

	@Nested
	class InvalidCredentials {

		@BeforeEach
		void prepareUsers() {
			givenPassword(USER1, PASSWORD);
			deactivate(USER2);
		}

		@ParameterizedTest
		@CsvSource({ "user1@example.com, senha-errada", "outro@example.com, x", "user2@example.com, qualquer" })
		void returnUnauthorized(String email, String password) throws Exception {
			login(email, password).andExpect(status().isUnauthorized());
		}

		@ParameterizedTest
		@CsvSource({ "user1@example.com, senha-errada", "outro@example.com, x", "user2@example.com, qualquer" })
		void returnInvalidCredentialsCode(String email, String password) throws Exception {
			login(email, password).andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
		}

		@ParameterizedTest
		@CsvSource({ "user1@example.com, senha-errada", "outro@example.com, x", "user2@example.com, qualquer" })
		void returnAGenericMessage(String email, String password) throws Exception {
			login(email, password).andExpect(jsonPath("$.message").value("E-mail ou senha inválidos"));
		}
	}

	@Test
	void userWithoutPasswordReturnsUnauthorized() throws Exception {
		login(USER2, "qualquer-coisa").andExpect(status().isUnauthorized());
	}

	@Test
	void userWithoutPasswordReturnsInvalidCredentialsCode() throws Exception {
		login(USER2, "qualquer-coisa").andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
	}

	@Test
	void temporaryPasswordReturnsUnauthorized() throws Exception {
		String temporary = temporaryPasswordFor(USER1);

		login(USER1, temporary).andExpect(status().isUnauthorized());
	}

	@Test
	void temporaryPasswordReturnsInvalidCredentialsCode() throws Exception {
		String temporary = temporaryPasswordFor(USER1);

		login(USER1, temporary).andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
	}

	@Test
	void emptyFieldsReturnBadRequest() throws Exception {
		login("", "").andExpect(status().isBadRequest());
	}

	@Test
	void emptyFieldsReturnValidationErrorCode() throws Exception {
		login("", "").andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
	}

	@Test
	void passwordLongerThanSeventyTwoBytesReturnsUnauthorized() throws Exception {
		givenPassword(USER1, PASSWORD);

		login(USER1, "x".repeat(73)).andExpect(status().isUnauthorized());
	}

	@Test
	void malformedEmailReturnsBadRequest() throws Exception {
		login("nao-e-email", "x").andExpect(status().isBadRequest());
	}

	@Nested
	class AfterFiveFailures {

		@BeforeEach
		void failFiveTimes() throws Exception {
			givenPassword(USER1, PASSWORD);
			for (int i = 0; i < 5; i++) {
				login(USER1, WRONG_PASSWORD);
			}
		}

		@Test
		void correctPasswordReturnsLocked() throws Exception {
			login(USER1, PASSWORD).andExpect(status().isLocked());
		}

		@Test
		void correctPasswordReturnsAccountLockedCode() throws Exception {
			login(USER1, PASSWORD).andExpect(jsonPath("$.code").value("ACCOUNT_LOCKED"));
		}

		@Test
		void lockIsStillActiveOneSecondBeforeFifteenMinutes() throws Exception {
			clock.advance(Duration.ofMinutes(15).minusSeconds(1));

			login(USER1, PASSWORD).andExpect(status().isLocked());
		}

		@Test
		void lockEndsAfterFifteenMinutes() throws Exception {
			clock.advance(Duration.ofMinutes(15));

			login(USER1, PASSWORD).andExpect(status().isOk());
		}
	}

	@Test
	void fourFailuresDoNotLock() throws Exception {
		givenPassword(USER1, PASSWORD);
		for (int i = 0; i < 4; i++) {
			login(USER1, WRONG_PASSWORD);
		}

		login(USER1, PASSWORD).andExpect(status().isOk());
	}

	@Test
	void successResetsTheFailureCounter() throws Exception {
		givenPassword(USER1, PASSWORD);
		login(USER1, WRONG_PASSWORD);
		login(USER1, WRONG_PASSWORD);

		login(USER1, PASSWORD);

		assertThat(userRow(USER1).get("failed_login_attempts")).isEqualTo(0);
	}
}
