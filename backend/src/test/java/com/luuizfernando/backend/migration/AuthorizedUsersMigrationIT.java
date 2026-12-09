package com.luuizfernando.backend.migration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.catchThrowable;

import java.io.PrintWriter;
import java.io.StringWriter;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

@Testcontainers
class AuthorizedUsersMigrationIT {

	@Container
	static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:18-alpine");

	private static final AtomicInteger SCHEMA_SEQ = new AtomicInteger();

	private DriverManagerDataSource dataSource;
	private JdbcTemplate jdbc;
	private String schema;

	@BeforeEach
	void useFreshSchema() {
		schema = "mig_" + SCHEMA_SEQ.incrementAndGet();
		dataSource = new DriverManagerDataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword());
		jdbc = new JdbcTemplate(dataSource);
	}

	private void migrate(String emails) {
		Flyway.configure()
				.dataSource(dataSource)
				.schemas(schema)
				.createSchemas(true)
				.javaMigrations(new AuthorizedUsersMigration(emails))
				.load()
				.migrate();
	}

	private List<Object> storedEmails() {
		return jdbc.queryForList("SELECT email FROM " + schema + ".authorized_user ORDER BY email", Object.class);
	}

	private Map<String, Object> userRow(String email) {
		return jdbc.queryForMap("SELECT * FROM " + schema + ".authorized_user WHERE email = ?", email);
	}

	private int authorizedUsersRuns() {
		return jdbc.queryForObject("SELECT count(*) FROM " + schema
				+ ".flyway_schema_history WHERE description = 'authorized users'", Integer.class);
	}

	private static String stackTrace(Throwable e) {
		StringWriter out = new StringWriter();
		e.printStackTrace(new PrintWriter(out));
		return out.toString();
	}

	@Nested
	class FirstRun {

		@BeforeEach
		void migrateList() {
			migrate(" User1@Example.com , joao.silva@example.com");
		}

		@Test
		void insertsTheNormalizedEmails() {
			assertThat(storedEmails()).containsExactly("joao.silva@example.com", "user1@example.com");
		}

		@Test
		void derivesTheDisplayName() {
			assertThat(userRow("joao.silva@example.com")).containsEntry("display_name", "Joao Silva");
		}

		@Test
		void derivesTheHandle() {
			assertThat(userRow("joao.silva@example.com")).containsEntry("handle", "@joao.silva");
		}

		@Test
		void insertsUsersAsActive() {
			assertThat(userRow("joao.silva@example.com")).containsEntry("active", true);
		}
	}

	@Nested
	class ListChanged {

		@BeforeEach
		void replaceUser2WithUser3() {
			migrate("user1@example.com,user2@example.com");
			jdbc.update("UPDATE " + schema + ".authorized_user SET password_hash = 'h', email_confirmed = TRUE,"
					+ " display_name = 'Custom' WHERE email = 'user2@example.com'");
			migrate("user1@example.com,user3@example.com");
		}

		@Test
		void keepsRemainingEmailActive() {
			assertThat(userRow("user1@example.com")).containsEntry("active", true);
		}

		@Test
		void deactivatesRemovedEmail() {
			assertThat(userRow("user2@example.com")).containsEntry("active", false);
		}

		@Test
		void keepsRemovedEmailRow() {
			assertThat(storedEmails()).contains("user2@example.com");
		}

		@Test
		void insertsAddedEmailAsActive() {
			assertThat(userRow("user3@example.com")).containsEntry("active", true);
		}

		@Nested
		class RemovedEmailReturns {

			@BeforeEach
			void addUser2Back() {
				migrate("user1@example.com,user2@example.com,user3@example.com");
			}

			@Test
			void reactivatesIt() {
				assertThat(userRow("user2@example.com")).containsEntry("active", true);
			}

			@Test
			void keepsItsPasswordHash() {
				assertThat(userRow("user2@example.com")).containsEntry("password_hash", "h");
			}

			@Test
			void keepsItsEmailConfirmation() {
				assertThat(userRow("user2@example.com")).containsEntry("email_confirmed", true);
			}

			@Test
			void keepsItsDisplayName() {
				assertThat(userRow("user2@example.com")).containsEntry("display_name", "Custom");
			}
		}
	}

	@Test
	void doesNotRerunWhenTheNormalizedListIsUnchanged() {
		migrate("user1@example.com");
		int runs = authorizedUsersRuns();

		migrate("USER1@example.com ");

		assertThat(authorizedUsersRuns()).isEqualTo(runs);
	}

	@Test
	void historyNeverStoresEmails() {
		migrate("user1@example.com");

		List<String> rows = jdbc.queryForList("SELECT concat_ws('|', description, script) FROM " + schema
				+ ".flyway_schema_history", String.class);

		assertThat(rows).noneMatch(r -> r.contains("user1"));
	}

	@Test
	void emptyListFailsNamingTheVariable() {
		assertThatThrownBy(() -> migrate("")).hasStackTraceContaining("LUZICHAT_AUTHORIZED_EMAILS");
	}

	@Test
	void invalidListFailsReportingTheFormat() {
		assertThatThrownBy(() -> migrate("secret-value")).hasStackTraceContaining("formato inválido");
	}

	@Test
	void invalidListFailureDoesNotEchoTheValue() {
		Throwable failure = catchThrowable(() -> migrate("secret-value"));

		assertThat(stackTrace(failure)).doesNotContain("secret-value");
	}
}
