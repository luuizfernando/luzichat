package com.luuizfernando.backend.auth.dto;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class CredentialRequestsTest {

	private static final String SECRET = "segredo-123";

	@Test
	void loginRequestTrimsTheEmail() {
		assertThat(new LoginRequest(" user1@example.com ", SECRET).email()).isEqualTo("user1@example.com");
	}

	@Test
	void loginRequestToleratesNullEmail() {
		assertThat(new LoginRequest(null, SECRET).email()).isNull();
	}

	@Test
	void loginRequestToStringHidesThePassword() {
		assertThat(new LoginRequest("user1@example.com", SECRET).toString()).doesNotContain(SECRET);
	}

	@Test
	void changePasswordRequestTrimsTheEmail() {
		assertThat(new ChangePasswordRequest(" user1@example.com ", "temp", SECRET).email())
				.isEqualTo("user1@example.com");
	}

	@Test
	void changePasswordRequestToStringHidesTheTemporaryPassword() {
		assertThat(new ChangePasswordRequest("user1@example.com", "Temp23456789", SECRET).toString())
				.doesNotContain("Temp23456789");
	}

	@Test
	void changePasswordRequestToStringHidesTheNewPassword() {
		assertThat(new ChangePasswordRequest("user1@example.com", "Temp23456789", SECRET).toString())
				.doesNotContain(SECRET);
	}

	@Test
	void firstAccessRequestTrimsTheEmail() {
		assertThat(new FirstAccessRequest(" user1@example.com ").email()).isEqualTo("user1@example.com");
	}
}
