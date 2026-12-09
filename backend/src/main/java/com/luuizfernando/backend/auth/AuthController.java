package com.luuizfernando.backend.auth;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.luuizfernando.backend.auth.dto.AuthUserResponse;
import com.luuizfernando.backend.auth.dto.ChangePasswordRequest;
import com.luuizfernando.backend.auth.dto.FirstAccessRequest;
import com.luuizfernando.backend.auth.dto.FirstAccessResponse;
import com.luuizfernando.backend.auth.dto.LoginRequest;
import com.luuizfernando.backend.user.AuthorizedUserRepository;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

	private final AuthorizedUserRepository users;
	private final AuthService authService;
	private final SecurityContextRepository securityContextRepository;

	public AuthController(AuthorizedUserRepository users, AuthService authService,
			SecurityContextRepository securityContextRepository) {
		this.users = users;
		this.authService = authService;
		this.securityContextRepository = securityContextRepository;
	}

	@GetMapping("/session")
	ResponseEntity<?> session(Authentication authentication, CsrfToken csrfToken) {
		issueCsrfCookie(csrfToken);
		if (authentication == null || authentication instanceof AnonymousAuthenticationToken) {
			return unauthenticated();
		}
		return users.findByEmail(authentication.getName())
				.filter(u -> u.isActive())
				.<ResponseEntity<?>>map(u -> ResponseEntity.ok(AuthUserResponse.from(u)))
				.orElseGet(AuthController::unauthenticated);
	}

	@PostMapping("/first-access")
	ResponseEntity<FirstAccessResponse> firstAccess(@Valid @RequestBody FirstAccessRequest request) {
		String temporary = authService.firstAccess(request.email());
		return ResponseEntity.ok()
				.cacheControl(CacheControl.noStore())
				.body(new FirstAccessResponse(AuthService.normalize(request.email()), temporary));
	}

	@PostMapping("/password")
	ResponseEntity<Void> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
		authService.changePassword(request.email(), request.temporaryPassword(), request.newPassword());
		return ResponseEntity.noContent().build();
	}

	@PostMapping("/login")
	ResponseEntity<AuthUserResponse> login(@Valid @RequestBody LoginRequest body, HttpServletRequest request,
			HttpServletResponse response) {
		AuthService.LoginResult result = authService.login(body.email(), body.password());
		preventSessionFixation(request);
		SecurityContext context = SecurityContextHolder.createEmptyContext();
		context.setAuthentication(result.authentication());
		SecurityContextHolder.setContext(context);
		securityContextRepository.saveContext(context, request, response);
		return ResponseEntity.ok(AuthUserResponse.from(result.user()));
	}

	@PostMapping("/logout")
	ResponseEntity<Void> logout(HttpServletRequest request) {
		HttpSession session = request.getSession(false);
		if (session != null) {
			session.invalidate();
		}
		SecurityContextHolder.clearContext();
		return ResponseEntity.noContent().build();
	}

	private static void issueCsrfCookie(CsrfToken csrfToken) {
		csrfToken.getToken();
	}

	private static void preventSessionFixation(HttpServletRequest request) {
		if (request.getSession(false) != null) {
			request.changeSessionId();
		}
	}

	private static ResponseEntity<?> unauthenticated() {
		return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
				.body(new ApiError(ApiErrorCode.UNAUTHENTICATED, "Sessão ausente ou encerrada"));
	}
}
