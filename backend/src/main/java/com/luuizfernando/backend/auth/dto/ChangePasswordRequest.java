package com.luuizfernando.backend.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ChangePasswordRequest(
		@NotBlank @Email String email,
		@NotEmpty String temporaryPassword,
		@NotNull @Size(min = 8, max = 128) String newPassword) {

	public ChangePasswordRequest {
		email = email == null ? null : email.trim();
	}

	@Override
	public String toString() {
		return "ChangePasswordRequest[email=" + email + ", temporaryPassword=***, newPassword=***]";
	}
}
