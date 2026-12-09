package com.luuizfernando.backend.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

public record LoginRequest(@NotBlank @Email String email, @NotEmpty String password) {

	public LoginRequest {
		email = email == null ? null : email.trim();
	}

	@Override
	public String toString() {
		return "LoginRequest[email=" + email + ", password=***]";
	}
}
