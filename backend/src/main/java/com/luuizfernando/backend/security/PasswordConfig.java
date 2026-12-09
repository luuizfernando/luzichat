package com.luuizfernando.backend.security;

import java.util.Map;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.DelegatingPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration(proxyBeanMethods = false)
public class PasswordConfig {

	private static final String ARGON2 = "argon2@SpringSecurity_v5_8";
	private static final String LEGACY_BCRYPT = "bcrypt";

	@Bean
	PasswordEncoder passwordEncoder() {
		return new DelegatingPasswordEncoder(ARGON2, Map.of(
				ARGON2, Argon2PasswordEncoder.defaultsForSpringSecurity_v5_8(),
				LEGACY_BCRYPT, new BCryptPasswordEncoder()));
	}
}
