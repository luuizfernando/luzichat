package com.luuizfernando.backend.user;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class UserProfileFactoryTest {

	private static final String LONG_EMAIL = "a".repeat(120) + "@example.com";

	@ParameterizedTest
	@CsvSource({
			"joao.silva@example.com, Joao Silva",
			"maria@example.com, Maria",
			"a_b-c@example.com, A B C",
			"user1@example.com, User1",
			"x@example.com, X",
			"JOAO.SILVA@example.com, Joao Silva"
	})
	void derivesDisplayNameFromEmailLocalPart(String email, String displayName) {
		assertThat(UserProfileFactory.fromEmail(email).displayName()).isEqualTo(displayName);
	}

	@ParameterizedTest
	@CsvSource({
			"joao.silva@example.com, @joao.silva",
			"maria@example.com, @maria",
			"a_b-c@example.com, @a_b-c",
			"user1@example.com, @user1",
			"x@example.com, @x",
			"JOAO.SILVA@example.com, @joao.silva"
	})
	void derivesHandleFromEmailLocalPart(String email, String handle) {
		assertThat(UserProfileFactory.fromEmail(email).handle()).isEqualTo(handle);
	}

	@ParameterizedTest
	@CsvSource({
			"joao.silva@example.com, JS",
			"maria@example.com, MA",
			"a_b-c@example.com, AB",
			"user1@example.com, US",
			"x@example.com, X",
			"JOAO.SILVA@example.com, JS"
	})
	void derivesInitialsFromEmailLocalPart(String email, String initials) {
		assertThat(UserProfileFactory.fromEmail(email).initials()).isEqualTo(initials);
	}

	@ParameterizedTest
	@CsvSource({ "Ana Clara Souza, AC", "Bia, BI" })
	void initialsFromDisplayNameUseFirstTwoWords(String displayName, String initials) {
		assertThat(UserProfileFactory.initialsOf(displayName)).isEqualTo(initials);
	}

	@Test
	void truncatesDisplayNameToColumnLimit() {
		assertThat(UserProfileFactory.fromEmail(LONG_EMAIL).displayName()).hasSizeLessThanOrEqualTo(100);
	}

	@Test
	void truncatesHandleToColumnLimit() {
		assertThat(UserProfileFactory.fromEmail(LONG_EMAIL).handle()).hasSizeLessThanOrEqualTo(64);
	}
}
