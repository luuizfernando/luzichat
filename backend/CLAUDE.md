# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Backend of Luzichat, a private Discord-like app (monorepo: `../frontend` is Angular). Spring Boot 4.2,
Java 25, Spring Security 7, Spring Session JDBC, Flyway, PostgreSQL 18. `README.md` here is the
detailed reference (env vars, endpoints, auth rules, cookies, admin SQL); keep it in sync with
behaviour changes, as the constitution requires (Principle V).

## Commands

Requires JDK 25 in `JAVA_HOME` and Docker running (Testcontainers).

```bash
./mvnw verify                                   # unit (*Test, surefire) + integration (*IT, failsafe)
./mvnw test                                     # unit tests only
./mvnw test -Dtest=LoginAttemptPolicyTest       # single unit test
./mvnw verify -Dit.test=LoginIT -Dtest=skip -Dsurefire.failIfNoSpecifiedTests=false   # single IT
./mvnw spring-boot:test-run                     # run app against a throwaway Testcontainers Postgres
./mvnw spring-boot:run                          # run against a real DB (needs POSTGRES_HOST/PASSWORD, LUZICHAT_AUTHORIZED_EMAILS)
```

The compose `db` service publishes no port, so `spring-boot:run` against it needs a port mapping or
a separate Postgres. `spring-boot:test-run` uses `TestBackendApplication` and the test allowlist.

## Architecture

Packages under `com.luuizfernando.backend`:

- `auth/` — `AuthController` (`/api/auth/*`) → `AuthService`. Errors are thrown as `AuthException`
  (static factories carry `ApiErrorCode` + HTTP status) and rendered by `AuthExceptionHandler` as
  `{ code, message }`. `LoginAttemptPolicy` handles the 5-failures/15-min lock; it mutates the user
  inside the transaction, which is why those service methods use `noRollbackFor = AuthException.class`.
- `security/` — `PasswordConfig` hashes with Argon2id (BCrypt's 72-byte limit is below the 128-char
  password max; legacy `{bcrypt}` hashes still verify). `SecurityConfig` holds the whitelist of public endpoints; `SessionConfig` configures
  the `LUZICHAT_SESSION` cookie and overrides Spring Session's delete query (sessions never expire,
  so the default delete would not remove them). Login is done manually in the controller (no
  `formLogin`): authenticate via `AuthenticationManager`, `changeSessionId()`, save the context
  through `SecurityContextRepository`. 401s go through `JsonAuthenticationEntryPoint` (JSON, no redirect).
- `user/` — `AuthorizedUser` JPA entity (state transitions live on the entity), repository with
  `findByEmailForUpdate` (pessimistic lock used by every state-changing auth flow), and
  `UserProfileFactory` deriving display name/handle/initials from the email local part.
- `migration/` — `AuthorizedUsersMigration` is a Spring `@Component` Flyway `JavaMigration`
  (repeatable; checksum = CRC32 of the normalized list) that syncs `authorized_user` with
  `luzichat.authorized-emails`. There is no signup: users exist only through this allowlist.
- `config/ClockConfig` — a `Clock` bean; all time-dependent logic must use it (tests swap in `MutableClock`).

Schema: Flyway SQL in `src/main/resources/db/migration`, Hibernate `ddl-auto: validate`. Never edit an
applied `V*` file (even comments break checksums on migrated DBs); add a new `V<n>__...sql`.
New `luzichat.*` properties must be added to `META-INF/additional-spring-configuration-metadata.json`.

## Constraints

- Every new endpoint, WebSocket or signaling channel must require authentication. Only the four
  `/api/auth/*` entry endpoints (session, first-access, password, login) may be public; adding
  another needs a constitution amendment (`../.specify/memory/constitution.md`, Principle I).
  `/actuator/health` is permitted only because Nginx does not expose it.
- State-changing requests need CSRF (`X-XSRF-TOKEN` header = `XSRF-TOKEN` cookie, issued by
  `GET /api/auth/session`).
- Real authorized emails are confidential: never put them in code, tests, docs or commits. Tests use
  only `user1@example.com`/`user2@example.com` from `src/test/resources/config/application.yaml`
  (which overrides the main config).
- Error messages must stay generic and must never echo emails from the allowlist.
- No explanatory comments in code; put context in `README.md` or in better names.
- Features follow the Spec Kit flow (`../specs/<feature>/` spec → plan → tasks); API contracts live in
  `../specs/001-login-home-screen/contracts/`.

## Test policy

Every test in this project follows these rules. They apply both to new tests and to any test you touch.

- **One assertion per test.** A test checks exactly one fact: one `assertThat(...)`, one `andExpect(...)`
  or one `assertThatThrownBy(...)`. A response's status and its error `code` are two facts, so they are two
  tests. Setup steps (arrange) never assert; if a precondition matters, it gets its own test.
- **Independent tests.** No test sets up state for another or relies on execution order. Each test must
  pass when run alone and in any order. Shared setup goes in `@BeforeEach` (it runs again for every
  test), and scenarios with several facts to check are grouped in a `@Nested` class whose
  `@BeforeEach` performs the arrange + act and whose tests each assert one thing. See `LoginIT.CorrectCredentials`.
- **No minimum, no "looks good enough".** Test everything that can fail: every condition, branch,
  boundary (e.g. 7/8 and 128/129 characters) and computed value. The suite is insufficient while any
  condition is unexplored.
- **Don't skip trivial tests.** They are cheap and document behaviour (e.g. `toString` hiding passwords).
- **Test bugs exhaustively.** Bugs cluster: when you find one, write a test that reproduces it, then
  probe that function and its neighbours with more tests.
- **Fast.** Slow tests stop being run. Prefer unit tests for logic; keep `*IT` for behaviour that needs
  Spring, the database or the HTTP layer. Reuse the cached Spring context (don't add `@DirtiesContext`,
  `@MockitoBean` or per-class config that forces a new context) and the shared Testcontainers DB.
- **F.I.R.S.T.**: Fast, Independent, Repeatable (no dependence on wall-clock time, network or
  machine; inject `Clock` and use `MutableClock`/`Clock.fixed`), Self-validating (pass/fail only,
  no output to inspect by hand), Timely (written together with the code they cover).
- **Clean, expressive tests.** Treat test code like production code. Build a domain-specific test API
  instead of repeating HTTP/JSON plumbing: `IntegrationTest` provides `firstAccess`,
  `temporaryPasswordFor`, `changePassword`, `login`, `loginAs`, `logout`, `session`, `givenPassword`,
  `deactivate`, `userRow`, `cookie`, `postJson` (adds CSRF) and `clock`. Extend it when a new feature
  needs new steps. Use `@ParameterizedTest` to apply the same single assertion across many inputs.
- **Never change a test to make it pass**; fix the code under test. Tests change only when the
  requirement changes and the owner approves (constitution Principle IV).

Infrastructure: integration tests extend `IntegrationTest` (`@SpringBootTest` + MockMvc with the real
security and session filters, Postgres via Testcontainers `postgres:18-alpine`, and a `@BeforeEach`
that resets `authorized_user` and clears `spring_session`). Name integration tests `*IT` (failsafe,
`verify`) and unit tests `*Test` (surefire).
