package com.luuizfernando.backend.migration;

import java.nio.charset.StandardCharsets;
import java.sql.Array;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.util.zip.CRC32;

import org.flywaydb.core.api.MigrationVersion;
import org.flywaydb.core.api.migration.Context;
import org.flywaydb.core.api.migration.JavaMigration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.luuizfernando.backend.user.UserProfile;
import com.luuizfernando.backend.user.UserProfileFactory;

@Component
public class AuthorizedUsersMigration implements JavaMigration {

	private static final String UPSERT = """
			INSERT INTO authorized_user (email, display_name, handle, active)
			VALUES (?, ?, ?, TRUE)
			ON CONFLICT (email) DO UPDATE SET active = TRUE, updated_at = now()
			WHERE authorized_user.active = FALSE
			""";

	private static final String DEACTIVATE_OTHERS = """
			UPDATE authorized_user SET active = FALSE, updated_at = now()
			WHERE active = TRUE AND NOT (email = ANY (?))
			""";

	private static final MigrationVersion REPEATABLE_MIGRATION = null;

	private final String rawEmails;

	public AuthorizedUsersMigration(@Value("${luzichat.authorized-emails:}") String rawEmails) {
		this.rawEmails = rawEmails;
	}

	@Override
	public MigrationVersion getVersion() {
		return REPEATABLE_MIGRATION;
	}

	@Override
	public String getDescription() {
		return "authorized users";
	}

	@Override
	public Integer getChecksum() {
		CRC32 crc = new CRC32();
		crc.update(String.join(",", AuthorizedEmails.parse(rawEmails).values()).getBytes(StandardCharsets.UTF_8));
		return (int) crc.getValue();
	}

	@Override
	public boolean canExecuteInTransaction() {
		return true;
	}

	@Override
	public void migrate(Context context) throws Exception {
		AuthorizedEmails emails = AuthorizedEmails.parse(rawEmails);
		Connection connection = context.getConnection();

		try (PreparedStatement upsert = connection.prepareStatement(UPSERT)) {
			for (String email : emails.values()) {
				UserProfile profile = UserProfileFactory.fromEmail(email);
				upsert.setString(1, email);
				upsert.setString(2, profile.displayName());
				upsert.setString(3, profile.handle());
				upsert.addBatch();
			}
			upsert.executeBatch();
		}

		Array list = connection.createArrayOf("varchar", emails.values().toArray());
		try (PreparedStatement deactivate = connection.prepareStatement(DEACTIVATE_OTHERS)) {
			deactivate.setArray(1, list);
			deactivate.executeUpdate();
		}
		finally {
			list.free();
		}
	}
}
