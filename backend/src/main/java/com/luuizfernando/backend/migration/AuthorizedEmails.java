package com.luuizfernando.backend.migration;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

public record AuthorizedEmails(List<String> values) {

	private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");

	public static AuthorizedEmails parse(String raw) {
		if (raw == null || raw.isBlank()) {
			throw new IllegalStateException(
					"Nenhum e-mail autorizado configurado: defina LUZICHAT_AUTHORIZED_EMAILS no .env.");
		}
		List<String> emails = Arrays.stream(raw.split(","))
				.map(e -> e.trim().toLowerCase(Locale.ROOT))
				.filter(e -> !e.isEmpty())
				.distinct()
				.sorted()
				.toList();
		long invalid = emails.stream().filter(e -> !EMAIL.matcher(e).matches() || e.length() > 254).count();
		if (emails.isEmpty() || invalid > 0) {
			throw new IllegalStateException("LUZICHAT_AUTHORIZED_EMAILS contém " + invalid
					+ " e-mail(s) com formato inválido.");
		}
		return new AuthorizedEmails(emails);
	}

	@Override
	public String toString() {
		return "AuthorizedEmails[" + values.size() + " e-mail(s)]";
	}
}
