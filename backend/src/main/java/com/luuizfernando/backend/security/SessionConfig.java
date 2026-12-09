package com.luuizfernando.backend.security;

import java.time.Duration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.session.config.SessionRepositoryCustomizer;
import org.springframework.session.jdbc.JdbcIndexedSessionRepository;
import org.springframework.session.web.http.DefaultCookieSerializer;

@Configuration(proxyBeanMethods = false)
public class SessionConfig {

	static final String COOKIE_NAME = "LUZICHAT_SESSION";
	static final Duration BROWSER_COOKIE_MAX_AGE_LIMIT = Duration.ofDays(400);
	static final String DELETE_SESSION_BY_ID_QUERY = "DELETE FROM %TABLE_NAME% WHERE SESSION_ID = ?";

	@Bean
	DefaultCookieSerializer cookieSerializer(@Value("${luzichat.cookie-secure:false}") boolean secure) {
		DefaultCookieSerializer serializer = new DefaultCookieSerializer();
		serializer.setCookieName(COOKIE_NAME);
		serializer.setCookiePath("/");
		serializer.setUseHttpOnlyCookie(true);
		serializer.setSameSite("Lax");
		serializer.setUseSecureCookie(secure);
		serializer.setCookieMaxAge((int) BROWSER_COOKIE_MAX_AGE_LIMIT.toSeconds());
		return serializer;
	}

	@Bean
	SessionRepositoryCustomizer<JdbcIndexedSessionRepository> allowDeletingSessionsWithoutExpiration() {
		return repository -> repository.setDeleteSessionQuery(DELETE_SESSION_BY_ID_QUERY);
	}
}
