package com.luuizfernando.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import com.luuizfernando.backend.user.AuthorizedUser;

class LoginAttemptPolicyTest {

	private static final Instant NOW = Instant.parse("2026-12-09T12:00:00Z");
	private static final Duration FIFTEEN_MINUTES = Duration.ofMinutes(15);

	private final LoginAttemptPolicy policy = policyAt(NOW);

	private AuthorizedUser user;

	@BeforeEach
	void setUp() {
		user = new AuthorizedUser("user1@example.com", "User1", "@user1");
	}

	private static LoginAttemptPolicy policyAt(Instant instant) {
		return new LoginAttemptPolicy(Clock.fixed(instant, ZoneOffset.UTC));
	}

	private void fail(int times) {
		for (int i = 0; i < times; i++) {
			policy.recordFailure(user);
		}
	}

	@Nested
	class AfterFourFailures {

		@BeforeEach
		void failFourTimes() {
			fail(4);
		}

		@Test
		void userIsNotLocked() {
			assertThat(policy.isLocked(user)).isFalse();
		}

		@Test
		void failuresAreCounted() {
			assertThat(user.getFailedLoginAttempts()).isEqualTo(4);
		}
	}

	@Nested
	class AfterFiveFailures {

		@BeforeEach
		void failFiveTimes() {
			fail(5);
		}

		@Test
		void userIsLocked() {
			assertThat(policy.isLocked(user)).isTrue();
		}

		@Test
		void lockLastsFifteenMinutes() {
			assertThat(user.getLockedUntil()).isEqualTo(NOW.plus(FIFTEEN_MINUTES));
		}

		@Test
		void failureCounterRestarts() {
			assertThat(user.getFailedLoginAttempts()).isZero();
		}

		@Test
		void lockIsStillActiveAfterFourteenMinutes() {
			assertThat(policyAt(NOW.plus(Duration.ofMinutes(14))).isLocked(user)).isTrue();
		}

		@Test
		void lockIsStillActiveOneNanosecondBeforeFifteenMinutes() {
			assertThat(policyAt(NOW.plus(FIFTEEN_MINUTES).minusNanos(1)).isLocked(user)).isTrue();
		}

		@Test
		void lockExpiresAfterFifteenMinutes() {
			assertThat(policyAt(NOW.plus(FIFTEEN_MINUTES)).isLocked(user)).isFalse();
		}

		@Test
		void successClearsTheLock() {
			policy.recordSuccess(user);

			assertThat(user.getLockedUntil()).isNull();
		}
	}

	@Test
	void lockEndIsTruncatedToDatabaseMicrosecondPrecision() {
		Instant withNanos = NOW.plusNanos(123_456_789);
		LoginAttemptPolicy nanoPolicy = policyAt(withNanos);
		for (int i = 0; i < 5; i++) {
			nanoPolicy.recordFailure(user);
		}

		assertThat(user.getLockedUntil()).isEqualTo(NOW.plusNanos(123_456_000).plus(FIFTEEN_MINUTES));
	}

	@Test
	void successResetsTheFailureCounter() {
		fail(2);

		policy.recordSuccess(user);

		assertThat(user.getFailedLoginAttempts()).isZero();
	}
}
