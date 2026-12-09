package com.luuizfernando.backend.auth.dto;

public record FirstAccessResponse(String email, String temporaryPassword) {

	@Override
	public String toString() {
		return "FirstAccessResponse[email=" + email + ", temporaryPassword=***]";
	}
}
