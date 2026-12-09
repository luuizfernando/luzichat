package com.luuizfernando.backend.user;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

public interface AuthorizedUserRepository extends JpaRepository<AuthorizedUser, Long> {

	Optional<AuthorizedUser> findByEmail(String email);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select u from AuthorizedUser u where u.email = :email")
	Optional<AuthorizedUser> findByEmailForUpdate(@Param("email") String email);
}
