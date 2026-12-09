package com.luuizfernando.backend.user;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name = "authorized_user")
public class AuthorizedUser {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, unique = true, length = 254)
	private String email;

	@Column(name = "display_name", nullable = false, length = 100)
	private String displayName;

	@Column(nullable = false, unique = true, length = 64)
	private String handle;

	@Column(name = "password_hash")
	private String passwordHash;

	@Column(name = "temporary_password_hash")
	private String temporaryPasswordHash;

	@Column(name = "temporary_password_created_at")
	private Instant temporaryPasswordCreatedAt;

	@Column(name = "email_confirmed", nullable = false)
	private boolean emailConfirmed;

	@Column(nullable = false)
	private boolean active = true;

	@Column(name = "failed_login_attempts", nullable = false)
	private int failedLoginAttempts;

	@Column(name = "locked_until")
	private Instant lockedUntil;

	@Column(name = "created_at", nullable = false, updatable = false, insertable = false)
	private Instant createdAt;

	@Column(name = "updated_at", nullable = false)
	private Instant updatedAt = Instant.now();

	protected AuthorizedUser() {
	}

	public AuthorizedUser(String email, String displayName, String handle) {
		this.email = email;
		this.displayName = displayName;
		this.handle = handle;
	}

	@PreUpdate
	void touch() {
		updatedAt = Instant.now();
	}

	public void issueTemporaryPassword(String hash, Instant now) {
		temporaryPasswordHash = hash;
		temporaryPasswordCreatedAt = now;
		emailConfirmed = true;
	}

	public void definePassword(String hash) {
		passwordHash = hash;
		temporaryPasswordHash = null;
		temporaryPasswordCreatedAt = null;
	}

	public boolean hasTemporaryPassword() {
		return temporaryPasswordHash != null;
	}

	public boolean isLockedAt(Instant now) {
		return lockedUntil != null && lockedUntil.isAfter(now);
	}

	public Long getId() {
		return id;
	}

	public String getEmail() {
		return email;
	}

	public String getDisplayName() {
		return displayName;
	}

	public String getHandle() {
		return handle;
	}

	public String getPasswordHash() {
		return passwordHash;
	}

	public String getTemporaryPasswordHash() {
		return temporaryPasswordHash;
	}

	public Instant getTemporaryPasswordCreatedAt() {
		return temporaryPasswordCreatedAt;
	}

	public boolean isEmailConfirmed() {
		return emailConfirmed;
	}

	public boolean isActive() {
		return active;
	}

	public int getFailedLoginAttempts() {
		return failedLoginAttempts;
	}

	public void setFailedLoginAttempts(int failedLoginAttempts) {
		this.failedLoginAttempts = failedLoginAttempts;
	}

	public Instant getLockedUntil() {
		return lockedUntil;
	}

	public void setLockedUntil(Instant lockedUntil) {
		this.lockedUntil = lockedUntil;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}
}
