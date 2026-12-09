package com.luuizfernando.backend.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record FirstAccessRequest(@NotBlank @Email String email) {

	public FirstAccessRequest {
		email = email == null ? null : email.trim();
	}
}
