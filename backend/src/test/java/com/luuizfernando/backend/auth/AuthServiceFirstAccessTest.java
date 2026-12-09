package com.luuizfernando.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;

import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import com.luuizfernando.backend.user.AuthorizedUser;
import com.luuizfernando.backend.user.AuthorizedUserRepository;

class AuthServiceFirstAccessTest {

	private static final Instant NOW = Instant.parse("2026-12-09T12:00:00Z");
	private static final String EMAIL = "user1@example.com";
	private static final String TEMPORARY_PASSWORD = "Temp23456789";
	private static final String NEW_PASSWORD = "nova-senha-1";

	private final AuthorizedUserRepository users = mock(AuthorizedUserRepository.class);
	private final PasswordEncoder encoder = mock(PasswordEncoder.class);
	private final TemporaryPasswordGenerator generator = mock(TemporaryPasswordGenerator.class);
	private final Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);
	private final AuthService service = new AuthService(users, encoder, generator, new LoginAttemptPolicy(clock),
			clock, null);

	private AuthorizedUser user;

	@BeforeEach
	void setUp() {
		user = new AuthorizedUser(EMAIL, "User1", "@user1");
		when(users.findByEmailForUpdate(EMAIL)).thenReturn(Optional.of(user));
		when(users.findByEmailForUpdate("outro@example.com")).thenReturn(Optional.empty());
		when(generator.generate()).thenReturn(TEMPORARY_PASSWORD);
		when(encoder.encode(TEMPORARY_PASSWORD)).thenReturn("{hash}temp");
		when(encoder.encode(NEW_PASSWORD)).thenReturn("{hash}nova");
		when(encoder.matches(TEMPORARY_PASSWORD, "{hash}temp")).thenReturn(true);
	}

	private static void assertFailsWith(ApiErrorCode code, ThrowingCallable action) {
		assertThatThrownBy(action).isInstanceOfSatisfying(AuthException.class,
				e -> assertThat(e.getCode()).isEqualTo(code));
	}

	private static void ignoringAuthFailure(ThrowingCallable action) throws Throwable {
		try {
			action.call();
		}
		catch (AuthException expected) {
		}
	}

	@Nested
	class FirstAccessOfAuthorizedEmail {

		private String temporary;

		@BeforeEach
		void requestFirstAccessWithUnnormalizedEmail() {
			temporary = service.firstAccess("  USER1@example.com ");
		}

		@Test
		void returnsTheGeneratedTemporaryPassword() {
			assertThat(temporary).isEqualTo(TEMPORARY_PASSWORD);
		}

		@Test
		void confirmsTheEmail() {
			assertThat(user.isEmailConfirmed()).isTrue();
		}

		@Test
		void storesTheTemporaryPasswordHash() {
			assertThat(user.getTemporaryPasswordHash()).isEqualTo("{hash}temp");
		}

		@Test
		void recordsWhenTheTemporaryPasswordWasCreated() {
			assertThat(user.getTemporaryPasswordCreatedAt()).isEqualTo(NOW);
		}
	}

	@Test
	void firstAccessRejectsEmailOutsideTheList() {
		assertFailsWith(ApiErrorCode.NOT_AUTHORIZED, () -> service.firstAccess("outro@example.com"));
	}

	@Test
	void firstAccessRejectsInactiveUser() {
		ReflectionTestUtils.setField(user, "active", false);

		assertFailsWith(ApiErrorCode.NOT_AUTHORIZED, () -> service.firstAccess(EMAIL));
	}

	@Test
	void firstAccessRejectsAlreadyConfirmedEmail() {
		service.firstAccess(EMAIL);

		assertFailsWith(ApiErrorCode.ALREADY_CONFIRMED, () -> service.firstAccess(EMAIL));
	}

	@Nested
	class ChangePasswordWithValidTemporaryPassword {

		@BeforeEach
		void changePasswordWithUnnormalizedEmail() {
			service.firstAccess(EMAIL);
			service.changePassword(" User1@Example.com", TEMPORARY_PASSWORD, NEW_PASSWORD);
		}

		@Test
		void definesThePasswordHash() {
			assertThat(user.getPasswordHash()).isEqualTo("{hash}nova");
		}

		@Test
		void consumesTheTemporaryPassword() {
			assertThat(user.hasTemporaryPassword()).isFalse();
		}

		@Test
		void clearsTheTemporaryPasswordCreationTime() {
			assertThat(user.getTemporaryPasswordCreatedAt()).isNull();
		}
	}

	@Nested
	class ChangePasswordWithWrongTemporaryPassword {

		@BeforeEach
		void issueTemporaryPassword() {
			service.firstAccess(EMAIL);
		}

		@Test
		void isRejected() {
			assertFailsWith(ApiErrorCode.INVALID_TEMPORARY_PASSWORD,
					() -> service.changePassword(EMAIL, "errada", NEW_PASSWORD));
		}

		@Test
		void countsTheFailure() throws Throwable {
			ignoringAuthFailure(() -> service.changePassword(EMAIL, "errada", NEW_PASSWORD));

			assertThat(user.getFailedLoginAttempts()).isEqualTo(1);
		}

		@Test
		void doesNotDefineAPassword() throws Throwable {
			ignoringAuthFailure(() -> service.changePassword(EMAIL, "errada", NEW_PASSWORD));

			assertThat(user.getPasswordHash()).isNull();
		}
	}

	@Test
	void changePasswordWithoutTemporaryPasswordIsRejected() {
		assertFailsWith(ApiErrorCode.INVALID_TEMPORARY_PASSWORD,
				() -> service.changePassword(EMAIL, TEMPORARY_PASSWORD, NEW_PASSWORD));
	}

	@Test
	void changePasswordForEmailOutsideTheListIsRejected() {
		assertFailsWith(ApiErrorCode.INVALID_TEMPORARY_PASSWORD,
				() -> service.changePassword("outro@example.com", TEMPORARY_PASSWORD, NEW_PASSWORD));
	}

	@Test
	void changePasswordWhenLockedIsRejected() {
		service.firstAccess(EMAIL);
		user.setLockedUntil(NOW.plusSeconds(60));

		assertFailsWith(ApiErrorCode.ACCOUNT_LOCKED,
				() -> service.changePassword(EMAIL, TEMPORARY_PASSWORD, NEW_PASSWORD));
	}
}
