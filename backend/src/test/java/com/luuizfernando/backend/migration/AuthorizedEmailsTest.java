package com.luuizfernando.backend.migration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class AuthorizedEmailsTest {

	private static final String LIST_WITH_INVALID_EMAIL = "user1@example.com,secret-not-an-email";

	@Test
	void trimsSpaces() {
		assertThat(AuthorizedEmails.parse(" user1@example.com ").values()).containsExactly("user1@example.com");
	}

	@Test
	void lowercases() {
		assertThat(AuthorizedEmails.parse("User1@Example.COM").values()).containsExactly("user1@example.com");
	}

	@Test
	void removesDuplicatesIgnoringCaseAndSpaces() {
		assertThat(AuthorizedEmails.parse("user1@example.com, USER1@example.com ").values())
				.containsExactly("user1@example.com");
	}

	@Test
	void ignoresEmptyEntries() {
		assertThat(AuthorizedEmails.parse("user1@example.com,, ,").values()).containsExactly("user1@example.com");
	}

	@Test
	void sortsAlphabetically() {
		assertThat(AuthorizedEmails.parse("user2@example.com,user1@example.com").values())
				.containsExactly("user1@example.com", "user2@example.com");
	}

	@Test
	void emptyListIsRejected() {
		assertThatThrownBy(() -> AuthorizedEmails.parse("  ")).isInstanceOf(IllegalStateException.class);
	}

	@Test
	void emptyListErrorNamesTheVariable() {
		assertThatThrownBy(() -> AuthorizedEmails.parse("  ")).hasMessageContaining("LUZICHAT_AUTHORIZED_EMAILS");
	}

	@Test
	void invalidEmailIsRejected() {
		assertThatThrownBy(() -> AuthorizedEmails.parse(LIST_WITH_INVALID_EMAIL))
				.isInstanceOf(IllegalStateException.class);
	}

	@Test
	void invalidEmailErrorCountsTheInvalidEntries() {
		assertThatThrownBy(() -> AuthorizedEmails.parse(LIST_WITH_INVALID_EMAIL))
				.hasMessageContaining("1 e-mail(s) com formato inválido");
	}

	@Test
	void invalidEmailErrorDoesNotEchoTheInvalidEntry() {
		assertThatThrownBy(() -> AuthorizedEmails.parse(LIST_WITH_INVALID_EMAIL))
				.hasMessageNotContaining("secret-not-an-email");
	}

	@Test
	void invalidEmailErrorDoesNotEchoTheValidEntries() {
		assertThatThrownBy(() -> AuthorizedEmails.parse(LIST_WITH_INVALID_EMAIL))
				.hasMessageNotContaining("user1@example.com");
	}

	@Test
	void toStringDoesNotExposeEmails() {
		assertThat(AuthorizedEmails.parse("user1@example.com")).hasToString("AuthorizedEmails[1 e-mail(s)]");
	}
}
