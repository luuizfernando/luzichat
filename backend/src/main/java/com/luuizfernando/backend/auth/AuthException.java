package com.luuizfernando.backend.auth;

import org.springframework.http.HttpStatus;

public class AuthException extends RuntimeException {

	private final ApiErrorCode code;
	private final HttpStatus status;

	public AuthException(ApiErrorCode code, HttpStatus status, String message) {
		super(message);
		this.code = code;
		this.status = status;
	}

	public static AuthException invalidCredentials() {
		return new AuthException(ApiErrorCode.INVALID_CREDENTIALS, HttpStatus.UNAUTHORIZED, "E-mail ou senha inválidos");
	}

	public static AuthException locked() {
		return new AuthException(ApiErrorCode.ACCOUNT_LOCKED, HttpStatus.LOCKED,
				"Muitas tentativas. Tente novamente em alguns minutos.");
	}

	public static AuthException notAuthorized() {
		return new AuthException(ApiErrorCode.NOT_AUTHORIZED, HttpStatus.NOT_FOUND,
				"Este e-mail não tem acesso ao Luzichat.");
	}

	public static AuthException alreadyConfirmed() {
		return new AuthException(ApiErrorCode.ALREADY_CONFIRMED, HttpStatus.CONFLICT,
				"Este e-mail já foi confirmado. Fale com o administrador para liberar um novo acesso.");
	}

	public static AuthException invalidTemporaryPassword() {
		return new AuthException(ApiErrorCode.INVALID_TEMPORARY_PASSWORD, HttpStatus.BAD_REQUEST,
				"Senha temporária inválida");
	}

	public ApiErrorCode getCode() {
		return code;
	}

	public HttpStatus getStatus() {
		return status;
	}
}
