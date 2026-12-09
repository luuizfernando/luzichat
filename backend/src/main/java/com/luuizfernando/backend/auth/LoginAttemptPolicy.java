package com.luuizfernando.backend.auth;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

import org.springframework.stereotype.Component;

import com.luuizfernando.backend.user.AuthorizedUser;

@Component
public class LoginAttemptPolicy {

	static final int MAX_FAILURES = 5;
	static final Duration LOCK_DURATION = Duration.ofMinutes(15);
	private static final ChronoUnit POSTGRES_TIMESTAMP_PRECISION = ChronoUnit.MICROS;

	private final Clock clock;

	public LoginAttemptPolicy(Clock clock) {
		this.clock = clock;
	}

	public boolean isLocked(AuthorizedUser user) {
		return user.isLockedAt(clock.instant());
	}

	public void recordFailure(AuthorizedUser user) {
		int failures = user.getFailedLoginAttempts() + 1;
		if (failures >= MAX_FAILURES) {
			user.setFailedLoginAttempts(0);
			user.setLockedUntil(nowAtDatabasePrecision().plus(LOCK_DURATION));
		}
		else {
			user.setFailedLoginAttempts(failures);
		}
	}

	public void recordSuccess(AuthorizedUser user) {
		user.setFailedLoginAttempts(0);
		user.setLockedUntil(null);
	}

	private Instant nowAtDatabasePrecision() {
		return clock.instant().truncatedTo(POSTGRES_TIMESTAMP_PRECISION);
	}
}
