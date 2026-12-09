package com.luuizfernando.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;

import com.luuizfernando.backend.IntegrationTest;

class ChangePasswordIT extends IntegrationTest {

	private static final String NEW_PASSWORD = "nova-senha-1";
	private static final String WRONG_TEMPORARY_PASSWORD = "errada-errada";

	@Nested
	class ValidTemporaryPassword {

		private String temporary;
		private ResultActions result;

		@BeforeEach
		void changePasswordWithTemporaryOne() throws Exception {
			temporary = temporaryPasswordFor(USER1);
			result = changePassword(USER1, temporary, NEW_PASSWORD);
		}

		@Test
		void returnsNoContent() throws Exception {
			result.andExpect(status().isNoContent());
		}

		@Test
		void storesAPasswordHash() {
			assertThat((String) userRow(USER1).get("password_hash")).isNotBlank();
		}

		@Test
		void doesNotStoreThePlainPassword() {
			assertThat((String) userRow(USER1).get("password_hash")).doesNotContain(NEW_PASSWORD);
		}

		@Test
		void consumesTheTemporaryPasswordHash() {
			assertThat(userRow(USER1).get("temporary_password_hash")).isNull();
		}

		@Test
		void clearsTheTemporaryPasswordCreationTime() {
			assertThat(userRow(USER1).get("temporary_password_created_at")).isNull();
		}

		@Test
		void reusingTheTemporaryPasswordReturnsBadRequest() throws Exception {
			changePassword(USER1, temporary, "outra-senha-2").andExpect(status().isBadRequest());
		}

		@Test
		void reusingTheTemporaryPasswordReturnsInvalidTemporaryPasswordCode() throws Exception {
			changePassword(USER1, temporary, "outra-senha-2")
					.andExpect(jsonPath("$.code").value("INVALID_TEMPORARY_PASSWORD"));
		}
	}

	@Test
	void emailWithSpacesAndUppercaseIsRecognized() throws Exception {
		String temporary = temporaryPasswordFor(USER1);

		changePassword("  USER1@example.com ", temporary, NEW_PASSWORD).andExpect(status().isNoContent());
	}

	@Nested
	class NewPasswordLength {

		private String temporary;

		@BeforeEach
		void issueTemporaryPassword() throws Exception {
			temporary = temporaryPasswordFor(USER1);
		}

		@Test
		void sevenCharactersReturnBadRequest() throws Exception {
			changePassword(USER1, temporary, "x".repeat(7)).andExpect(status().isBadRequest());
		}

		@Test
		void sevenCharactersReturnValidationErrorCode() throws Exception {
			changePassword(USER1, temporary, "x".repeat(7)).andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
		}

		@Test
		void eightCharactersAreAccepted() throws Exception {
			changePassword(USER1, temporary, "x".repeat(8)).andExpect(status().isNoContent());
		}

		@Test
		void oneHundredTwentyEightCharactersAreAccepted() throws Exception {
			changePassword(USER1, temporary, "x".repeat(128)).andExpect(status().isNoContent());
		}

		@Test
		void oneHundredTwentyNineCharactersReturnBadRequest() throws Exception {
			changePassword(USER1, temporary, "x".repeat(129)).andExpect(status().isBadRequest());
		}

		@Test
		void oneHundredTwentyNineCharactersReturnValidationErrorCode() throws Exception {
			changePassword(USER1, temporary, "x".repeat(129))
					.andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
		}
	}

	@Test
	void withoutFirstAccessReturnsBadRequest() throws Exception {
		changePassword(USER2, "qualquer-coisa", NEW_PASSWORD).andExpect(status().isBadRequest());
	}

	@Test
	void withoutFirstAccessReturnsInvalidTemporaryPasswordCode() throws Exception {
		changePassword(USER2, "qualquer-coisa", NEW_PASSWORD)
				.andExpect(jsonPath("$.code").value("INVALID_TEMPORARY_PASSWORD"));
	}

	@Test
	void wrongTemporaryPasswordReturnsBadRequest() throws Exception {
		temporaryPasswordFor(USER1);

		changePassword(USER1, WRONG_TEMPORARY_PASSWORD, NEW_PASSWORD).andExpect(status().isBadRequest());
	}

	@Test
	void wrongTemporaryPasswordReturnsInvalidTemporaryPasswordCode() throws Exception {
		temporaryPasswordFor(USER1);

		changePassword(USER1, WRONG_TEMPORARY_PASSWORD, NEW_PASSWORD)
				.andExpect(jsonPath("$.code").value("INVALID_TEMPORARY_PASSWORD"));
	}

	@Nested
	class AfterFiveWrongAttempts {

		private String temporary;

		@BeforeEach
		void failFiveTimes() throws Exception {
			temporary = temporaryPasswordFor(USER1);
			for (int i = 0; i < 5; i++) {
				changePassword(USER1, WRONG_TEMPORARY_PASSWORD, NEW_PASSWORD);
			}
		}

		@Test
		void correctTemporaryPasswordReturnsLocked() throws Exception {
			changePassword(USER1, temporary, NEW_PASSWORD).andExpect(status().isLocked());
		}

		@Test
		void correctTemporaryPasswordReturnsAccountLockedCode() throws Exception {
			changePassword(USER1, temporary, NEW_PASSWORD).andExpect(jsonPath("$.code").value("ACCOUNT_LOCKED"));
		}
	}

	@Test
	void fourWrongAttemptsDoNotLock() throws Exception {
		String temporary = temporaryPasswordFor(USER1);
		for (int i = 0; i < 4; i++) {
			changePassword(USER1, WRONG_TEMPORARY_PASSWORD, NEW_PASSWORD);
		}

		changePassword(USER1, temporary, NEW_PASSWORD).andExpect(status().isNoContent());
	}
}
