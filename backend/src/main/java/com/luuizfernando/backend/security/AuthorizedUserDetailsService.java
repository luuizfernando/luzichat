package com.luuizfernando.backend.security;

import java.util.List;

import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import com.luuizfernando.backend.user.AuthorizedUserRepository;

@Service
public class AuthorizedUserDetailsService implements UserDetailsService {

	private final AuthorizedUserRepository users;

	public AuthorizedUserDetailsService(AuthorizedUserRepository users) {
		this.users = users;
	}

	@Override
	public UserDetails loadUserByUsername(String email) {
		return users.findByEmail(email)
				.filter(u -> u.isActive() && u.getPasswordHash() != null)
				.map(u -> User.withUsername(u.getEmail()).password(u.getPasswordHash()).authorities(List.of()).build())
				.orElseThrow(() -> new UsernameNotFoundException("not found"));
	}
}
