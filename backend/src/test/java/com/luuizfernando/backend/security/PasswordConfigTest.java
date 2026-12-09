package com.luuizfernando.backend.security;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

class PasswordConfigTest {

	private static final String PASSWORD = "senha-correta";
	private static final String LONGEST_ACCEPTED_PASSWORD = "ç".repeat(128);

	private final PasswordEncoder encoder = new PasswordConfig().passwordEncoder();

	@Test
	void newHashesUseArgon2() {
		assertThat(encoder.encode(PASSWORD)).startsWith("{argon2@SpringSecurity_v5_8}");
	}

	@Test
	void newHashMatchesItsPassword() {
		assertThat(encoder.matches(PASSWORD, encoder.encode(PASSWORD))).isTrue();
	}

	@Test
	void newHashDoesNotMatchAnotherPassword() {
		assertThat(encoder.matches("senha-errada", encoder.encode(PASSWORD))).isFalse();
	}

	@Test
	void longestAcceptedPasswordCanBeHashed() {
		assertThat(encoder.matches(LONGEST_ACCEPTED_PASSWORD, encoder.encode(LONGEST_ACCEPTED_PASSWORD))).isTrue();
	}

	@Test
	void existingBcryptHashStillMatches() {
		String bcryptHash = "{bcrypt}" + new BCryptPasswordEncoder().encode(PASSWORD);

		assertThat(encoder.matches(PASSWORD, bcryptHash)).isTrue();
	}

	@Test
	void existingBcryptHashIsMarkedForUpgrade() {
		String bcryptHash = "{bcrypt}" + new BCryptPasswordEncoder().encode(PASSWORD);

		assertThat(encoder.upgradeEncoding(bcryptHash)).isTrue();
	}
}
