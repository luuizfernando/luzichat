package com.luuizfernando.backend.user;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;

public final class UserProfileFactory {

	static final int DISPLAY_NAME_MAX = 100;
	static final int HANDLE_MAX = 64;

	private UserProfileFactory() {
	}

	public static UserProfile fromEmail(String email) {
		String localPart = localPartOf(email);
		String displayName = truncate(displayNameOf(localPart), DISPLAY_NAME_MAX);
		String handle = truncate("@" + localPart, HANDLE_MAX);
		return new UserProfile(displayName, handle, initialsOf(displayName));
	}

	public static String initialsOf(String displayName) {
		List<String> words = words(displayName);
		if (words.isEmpty()) {
			return "?";
		}
		if (words.size() >= 2) {
			return (firstChar(words.get(0)) + firstChar(words.get(1))).toUpperCase(Locale.ROOT);
		}
		String word = words.getFirst();
		return word.substring(0, Math.min(2, word.length())).toUpperCase(Locale.ROOT);
	}

	private static String localPartOf(String email) {
		String normalized = email.trim().toLowerCase(Locale.ROOT);
		int at = normalized.indexOf('@');
		return at > 0 ? normalized.substring(0, at) : normalized;
	}

	private static String displayNameOf(String localPart) {
		List<String> words = words(localPart);
		if (words.isEmpty()) {
			return localPart;
		}
		return String.join(" ", words.stream().map(UserProfileFactory::capitalize).toList());
	}

	private static List<String> words(String value) {
		return Arrays.stream(value.split("[\\s._\\-+]+")).filter(w -> !w.isEmpty()).toList();
	}

	private static String capitalize(String word) {
		return word.substring(0, 1).toUpperCase(Locale.ROOT) + word.substring(1);
	}

	private static String firstChar(String word) {
		return word.substring(0, 1);
	}

	private static String truncate(String value, int max) {
		return value.length() <= max ? value : value.substring(0, max);
	}
}
