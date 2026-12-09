package com.luuizfernando.backend.auth;

import java.time.Clock;
import java.util.Locale;
import java.util.Optional;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.luuizfernando.backend.user.AuthorizedUser;
import com.luuizfernando.backend.user.AuthorizedUserRepository;

@Service
public class AuthService {

	private final AuthorizedUserRepository users;
	private final PasswordEncoder passwordEncoder;
	private final TemporaryPasswordGenerator temporaryPasswords;
	private final LoginAttemptPolicy attempts;
	private final Clock clock;
	private final AuthenticationManager authenticationManager;

	public AuthService(AuthorizedUserRepository users, PasswordEncoder passwordEncoder,
			TemporaryPasswordGenerator temporaryPasswords, LoginAttemptPolicy attempts, Clock clock,
			AuthenticationManager authenticationManager) {
		this.users = users;
		this.passwordEncoder = passwordEncoder;
		this.temporaryPasswords = temporaryPasswords;
		this.attempts = attempts;
		this.clock = clock;
		this.authenticationManager = authenticationManager;
	}

	static String normalize(String email) {
		return email.trim().toLowerCase(Locale.ROOT);
	}

	@Transactional
	public String firstAccess(String rawEmail) {
		AuthorizedUser user = users.findByEmailForUpdate(normalize(rawEmail))
				.filter(AuthorizedUser::isActive)
				.orElseThrow(AuthException::notAuthorized);
		if (user.isEmailConfirmed()) {
			throw AuthException.alreadyConfirmed();
		}
		String temporary = temporaryPasswords.generate();
		user.issueTemporaryPassword(passwordEncoder.encode(temporary), clock.instant());
		return temporary;
	}

	@Transactional(noRollbackFor = AuthException.class)
	public void changePassword(String rawEmail, String temporaryPassword, String newPassword) {
		AuthorizedUser user = users.findByEmailForUpdate(normalize(rawEmail))
				.filter(AuthorizedUser::isActive)
				.orElseThrow(AuthException::invalidTemporaryPassword);
		if (attempts.isLocked(user)) {
			throw AuthException.locked();
		}
		if (!user.hasTemporaryPassword()
				|| !passwordEncoder.matches(temporaryPassword, user.getTemporaryPasswordHash())) {
			attempts.recordFailure(user);
			throw AuthException.invalidTemporaryPassword();
		}
		user.definePassword(passwordEncoder.encode(newPassword));
		attempts.recordSuccess(user);
	}

	public record LoginResult(Authentication authentication, AuthorizedUser user) {
	}

	@Transactional(noRollbackFor = AuthException.class)
	public LoginResult login(String rawEmail, String password) {
		String email = normalize(rawEmail);
		Optional<AuthorizedUser> user = users.findByEmailForUpdate(email);
		if (user.isPresent() && attempts.isLocked(user.get())) {
			throw AuthException.locked();
		}
		try {
			Authentication authentication = authenticationManager
					.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(email, password));
			AuthorizedUser authenticated = user.orElseThrow(AuthException::invalidCredentials);
			attempts.recordSuccess(authenticated);
			return new LoginResult(authentication, authenticated);
		}
		catch (AuthenticationException ex) {
			user.filter(AuthorizedUser::isActive).ifPresent(attempts::recordFailure);
			throw AuthException.invalidCredentials();
		}
	}
}
