package com.luuizfernando.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;

import com.luuizfernando.backend.IntegrationTest;

class FirstAccessIT extends IntegrationTest {

	@Nested
	class AuthorizedEmail {

		private ResultActions result;

		@BeforeEach
		void requestFirstAccess() throws Exception {
			result = firstAccess(USER1);
		}

		@Test
		void returnsOk() throws Exception {
			result.andExpect(status().isOk());
		}

		@Test
		void forbidsCaching() throws Exception {
			result.andExpect(header().string("Cache-Control", containsString("no-store")));
		}

		@Test
		void returnsTheEmail() throws Exception {
			result.andExpect(jsonPath("$.email").value(USER1));
		}

		@Test
		void returnsATemporaryPassword() throws Exception {
			result.andExpect(jsonPath("$.temporaryPassword").isString());
		}

		@Test
		void confirmsTheEmail() {
			assertThat(userRow(USER1).get("email_confirmed")).isEqualTo(true);
		}

		@Test
		void storesTheTemporaryPasswordHash() {
			assertThat(userRow(USER1).get("temporary_password_hash")).isNotNull();
		}

		@Test
		void recordsWhenTheTemporaryPasswordWasCreated() {
			assertThat(userRow(USER1).get("temporary_password_created_at")).isNotNull();
		}
	}

	@Test
	void emailWithSpacesAndUppercaseIsAccepted() throws Exception {
		firstAccess("  USER1@Example.com ").andExpect(status().isOk());
	}

	@Test
	void emailWithSpacesAndUppercaseIsReturnedNormalized() throws Exception {
		firstAccess("  USER1@Example.com ").andExpect(jsonPath("$.email").value(USER1));
	}

	@Test
	void invalidEmailReturnsBadRequest() throws Exception {
		firstAccess("nao-e-email").andExpect(status().isBadRequest());
	}

	@Test
	void invalidEmailReturnsValidationErrorCode() throws Exception {
		firstAccess("nao-e-email").andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
	}

	@Test
	void emailOutsideTheListReturnsNotFound() throws Exception {
		firstAccess("outro@example.com").andExpect(status().isNotFound());
	}

	@Test
	void emailOutsideTheListReturnsNotAuthorizedCode() throws Exception {
		firstAccess("outro@example.com").andExpect(jsonPath("$.code").value("NOT_AUTHORIZED"));
	}

	@Test
	void inactiveEmailReturnsNotFound() throws Exception {
		deactivate(USER2);

		firstAccess(USER2).andExpect(status().isNotFound());
	}

	@Test
	void inactiveEmailReturnsNotAuthorizedCode() throws Exception {
		deactivate(USER2);

		firstAccess(USER2).andExpect(jsonPath("$.code").value("NOT_AUTHORIZED"));
	}

	@Nested
	class AlreadyConfirmedEmail {

		@BeforeEach
		void confirmEmail() throws Exception {
			firstAccess(USER1);
		}

		@Test
		void returnsConflict() throws Exception {
			firstAccess(USER1).andExpect(status().isConflict());
		}

		@Test
		void returnsAlreadyConfirmedCode() throws Exception {
			firstAccess(USER1).andExpect(jsonPath("$.code").value("ALREADY_CONFIRMED"));
		}

		@Test
		void doesNotReturnATemporaryPassword() throws Exception {
			firstAccess(USER1).andExpect(jsonPath("$.temporaryPassword").doesNotExist());
		}
	}

	@Nested
	class AfterAdminReset {

		private String previous;
		private String current;

		@BeforeEach
		void issueTwoTemporaryPasswords() throws Exception {
			previous = temporaryPasswordFor(USER1);
			jdbc.update("UPDATE authorized_user SET email_confirmed = FALSE WHERE email = ?", USER1);
			current = temporaryPasswordFor(USER1);
		}

		@Test
		void issuesADifferentTemporaryPassword() {
			assertThat(current).isNotEqualTo(previous);
		}

		@Test
		void previousTemporaryPasswordReturnsBadRequest() throws Exception {
			changePassword(USER1, previous, "nova-senha-1").andExpect(status().isBadRequest());
		}

		@Test
		void previousTemporaryPasswordReturnsInvalidTemporaryPasswordCode() throws Exception {
			changePassword(USER1, previous, "nova-senha-1")
					.andExpect(jsonPath("$.code").value("INVALID_TEMPORARY_PASSWORD"));
		}

		@Test
		void currentTemporaryPasswordIsAccepted() throws Exception {
			changePassword(USER1, current, "nova-senha-1").andExpect(status().isNoContent());
		}
	}
}
