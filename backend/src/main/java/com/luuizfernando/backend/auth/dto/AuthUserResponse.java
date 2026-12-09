package com.luuizfernando.backend.auth.dto;

import com.luuizfernando.backend.user.AuthorizedUser;
import com.luuizfernando.backend.user.UserProfileFactory;

public record AuthUserResponse(Long id, String email, String displayName, String handle, String initials) {

	public static AuthUserResponse from(AuthorizedUser user) {
		return new AuthUserResponse(user.getId(), user.getEmail(), user.getDisplayName(), user.getHandle(),
				UserProfileFactory.initialsOf(user.getDisplayName()));
	}
}
