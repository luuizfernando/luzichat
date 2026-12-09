package com.luuizfernando.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashSet;
import java.util.List;
import java.util.stream.Stream;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class TemporaryPasswordGeneratorTest {

	private static final int SAMPLE_SIZE = 1000;

	private final TemporaryPasswordGenerator generator = new TemporaryPasswordGenerator();

	private final List<String> sample = Stream.generate(generator::generate).limit(SAMPLE_SIZE).toList();

	@Test
	void generatesTwelveCharacters() {
		assertThat(sample).allMatch(password -> password.length() == 12);
	}

	@Test
	void generatesOnlyLettersAndDigits() {
		assertThat(sample).allMatch(password -> password.matches("[A-Za-z0-9]+"));
	}

	@Test
	void generatesNoWhitespace() {
		assertThat(sample).noneMatch(password -> password.chars().anyMatch(Character::isWhitespace));
	}

	@ParameterizedTest
	@ValueSource(strings = { "0", "O", "1", "l", "I" })
	void neverUsesAmbiguousCharacter(String ambiguous) {
		assertThat(sample).noneMatch(password -> password.contains(ambiguous));
	}

	@Test
	void generatesDistinctValues() {
		assertThat(new HashSet<>(sample)).hasSize(SAMPLE_SIZE);
	}
}
