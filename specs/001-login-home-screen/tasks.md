---

description: "Tasks for 001-login-home-screen"
---

# Tasks: Tela de Login e Tela Inicial Pós-Login

**Input**: Design documents from `specs/001-login-home-screen/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: Incluídos — exigidos pela Constituição (Princípio IV). Em cada história, escrever os testes primeiro e confirmar que falham.

**Organization**: Tarefas agrupadas por história da spec. Os rótulos seguem a numeração da spec:
`[US0]` Primeiro acesso (P1), `[US1]` Login (P1), `[US2]` Tela inicial (P2), `[US3]` Sessão e saída (P3).

**Regra de sigilo**: nenhum e-mail real em código, testes, docs ou commits — usar apenas
`@example.com`. Os reais ficam só no `.env` (ver [contracts/environment.md](contracts/environment.md)).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: história da spec atendida

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: arquivos de projeto e dependências

- [X] T001 Criar `.gitignore` na raiz ignorando `.env` (e `!.env.example`) em .gitignore
- [X] T002 [P] Criar `.env.example` com todas as variáveis de [contracts/environment.md](contracts/environment.md), apenas com valores de exemplo (`user1@example.com,user2@example.com`) em .env.example
- [X] T003 [P] Adicionar a dependência `org.springframework.session:spring-session-jdbc` (versão gerida pelo Spring Boot) em backend/pom.xml
- [X] T004 [P] Gerar a paleta verde (≈ `#5BE3A0`) com `ng generate @angular/material:theme-color` em frontend/src/_theme-colors.scss (research R10)
- [X] T005 [P] Criar proxy de desenvolvimento `/api` → `http://localhost:8080` em frontend/proxy.conf.json e referenciá-lo em `serve.options.proxyConfig` de frontend/angular.json
- [X] T006 [P] Criar frontend/public/robots.txt (`User-agent: *` / `Disallow: /`) e ajustar frontend/src/index.html (`lang="pt-BR"`, título "Luzichat", `<meta name="robots" content="noindex, nofollow">`) — FR-022

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: banco, allowlist, segurança base e infraestrutura de sessão no frontend

**⚠️ CRITICAL**: nenhuma história começa antes desta fase

### Backend

- [X] T007 Configurar backend/src/main/resources/application.yaml: datasource a partir de `POSTGRES_*` (host `db`, sobrescrevível), `spring.jpa.hibernate.ddl-auto=validate`, `spring.session.jdbc.initialize-schema=never`, sessão sem expiração por inatividade (`maxInactiveInterval` negativo — expiração fica para o futuro), cookie `LUZICHAT_SESSION` (`http-only`, `same-site=lax`, `secure=${LUZICHAT_COOKIE_SECURE:false}`, `max-age=400d`), `luzichat.authorized-emails=${LUZICHAT_AUTHORIZED_EMAILS:}`, actuator expondo só `health` (research R2, R9)
- [X] T008 Criar migration da tabela com os campos `authorized_user.id`, `authorized_user.email`, `authorized_user.display_name`, `authorized_user.handle`, `authorized_user.password_hash`, `authorized_user.temporary_password_hash`, `authorized_user.temporary_password_created_at`, `authorized_user.email_confirmed`, `authorized_user.active`, `authorized_user.failed_login_attempts`, `authorized_user.locked_until`, `authorized_user.created_at`, `authorized_user.updated_at` conforme data-model.md em backend/src/main/resources/db/migration/V1__create_authorized_user.sql
- [X] T009 [P] Criar as tabelas do Spring Session JDBC (script oficial PostgreSQL) em backend/src/main/resources/db/migration/V2__create_spring_session.sql
- [X] T010 Criar a entidade JPA mapeando todos os campos de `authorized_user` (data-model.md `authorized_user.*`) com `@PreUpdate` para `authorized_user.updated_at`, em backend/src/main/java/com/luuizfernando/backend/user/AuthorizedUser.java
- [X] T011 Criar repositório com `findByEmail` e `findByEmailForUpdate` (lock pessimista) em backend/src/main/java/com/luuizfernando/backend/user/AuthorizedUserRepository.java
- [X] T012 [P] Teste unitário da derivação de nome/@/iniciais (casos `joao.silva`, `maria`, `a_b-c`, números) em backend/src/test/java/com/luuizfernando/backend/user/UserProfileFactoryTest.java
- [X] T013 [P] Implementar derivação de `authorized_user.display_name` e `authorized_user.handle` (data-model.md; research R8) e de iniciais em backend/src/main/java/com/luuizfernando/backend/user/UserProfileFactory.java
- [X] T014 Criar configuração de teste com `luzichat.authorized-emails=user1@example.com,user2@example.com` em backend/src/test/resources/config/application.yaml (carregada junto à config principal; não altera testes existentes)
- [X] T015 Teste de integração (Testcontainers) da migration: insere a lista, normaliza maiúsculas/espaços, reaplica ao mudar a lista, marca `authorized_user.active=false` para removidos sem tocar senha/confirmação, e falha com lista vazia/inválida sem ecoar e-mails, em backend/src/test/java/com/luuizfernando/backend/migration/AuthorizedUsersMigrationIT.java
- [X] T016 Implementar a migration Java repetível (`JavaMigration`, `getVersion()==null`, `getChecksum()` = hash da lista normalizada, upsert via `PreparedStatement`, nunca sobrescreve `authorized_user.display_name`/`authorized_user.handle` existentes nem `authorized_user.password_hash`, `authorized_user.email_confirmed`, `authorized_user.locked_until`) em backend/src/main/java/com/luuizfernando/backend/migration/AuthorizedUsersMigration.java (research R1)
- [X] T017 [P] Criar beans `Clock` (UTC) e `PasswordEncoder` delegante em backend/src/main/java/com/luuizfernando/backend/config/ClockConfig.java e backend/src/main/java/com/luuizfernando/backend/security/PasswordConfig.java
- [X] T018 [P] Teste unitário da política de bloqueio com `Clock` fixo (5 falhas em 15 min bloqueiam; sucesso zera; bloqueio expira) em backend/src/test/java/com/luuizfernando/backend/auth/LoginAttemptPolicyTest.java
- [X] T019 Implementar `LoginAttemptPolicy` atualizando `authorized_user.failed_login_attempts` e `authorized_user.locked_until` (data-model.md; research R6) em backend/src/main/java/com/luuizfernando/backend/auth/LoginAttemptPolicy.java
- [X] T020 [P] Criar `ApiErrorCode` (enum com todos os códigos de [contracts/auth-api.md](contracts/auth-api.md) + `UNAUTHENTICATED`), record `ApiError(code, message)` e exceção `AuthException(code, httpStatus)` em backend/src/main/java/com/luuizfernando/backend/auth/ApiError.java e backend/src/main/java/com/luuizfernando/backend/auth/AuthException.java
- [X] T021 Implementar handler global (AuthException → status/JSON; `MethodArgumentNotValidException` → 400 `VALIDATION_ERROR`) em backend/src/main/java/com/luuizfernando/backend/auth/AuthExceptionHandler.java
- [X] T022 Implementar `UserDetailsService` que só autentica usuários com `authorized_user.active=true` e `authorized_user.password_hash` não nulo em backend/src/main/java/com/luuizfernando/backend/security/AuthorizedUserDetailsService.java
- [X] T023 Teste de integração de segurança: `/api/**` sem sessão → 401 JSON `UNAUTHENTICATED`; POST sem `X-XSRF-TOKEN` → 403; `GET /api/auth/session` emite cookie `XSRF-TOKEN`; rotas públicas acessíveis, em backend/src/test/java/com/luuizfernando/backend/security/SecurityConfigIT.java
- [X] T024 Implementar `SecurityConfig`: `csrf.spa()` (existe no Spring Security 7.2), públicos `GET /api/auth/session` e `POST /api/auth/{first-access,password,login}`, demais `/api/**` autenticados, `AuthenticationEntryPoint` 401 JSON, sem form login/httpBasic, beans `AuthenticationManager` e `HttpSessionSecurityContextRepository`, fixação de sessão `changeSessionId`, em backend/src/main/java/com/luuizfernando/backend/security/SecurityConfig.java (research R3, R4)
- [X] T025 Criar `AuthUserResponse` (id, email, displayName, handle, initials) e `AuthController` com `GET /api/auth/session` (200/401 conforme contrato) em backend/src/main/java/com/luuizfernando/backend/auth/dto/AuthUserResponse.java e backend/src/main/java/com/luuizfernando/backend/auth/AuthController.java

### Frontend

- [X] T026 Configurar tema M3 escuro (paleta de T004, Roboto, `color-scheme: dark`, superfícies `#1D1E21`/`#232428`, botão filled em pílula) em frontend/src/styles.scss (research R10)
- [X] T027 [P] Criar tipos `AuthUser` (data-model.md `AuthUser.id`, `AuthUser.email`, `AuthUser.displayName`, `AuthUser.handle`, `AuthUser.initials`), `ApiErrorCode` derivado de array `as const` (data-model.md `ApiError.code`), `ApiError` e mapa código → mensagem de [contracts/auth-api.md](contracts/auth-api.md#mapeamento-para-mensagens-da-ui) em frontend/src/app/core/auth/auth.models.ts
- [X] T028 [P] Testes com `HttpTestingController` para `session()`, `firstAccess()`, `changePassword()`, `login()`, `logout()` e conversão de erro HTTP → `ApiError` (incluindo rede/5xx) em frontend/src/app/core/auth/auth-api.spec.ts
- [X] T029 Implementar `AuthApi` (chamadas de [contracts/auth-api.md](contracts/auth-api.md), narrowing de `unknown` para `ApiError`) em frontend/src/app/core/auth/auth-api.ts
- [X] T030 [P] Testes do `SessionStore`: `load()` com 200 e 401, `setUser`, `clear`, signal `isAuthenticated` em frontend/src/app/core/auth/session.store.spec.ts
- [X] T031 Implementar `SessionStore` (`signal<AuthUser | null>`, `load()` via `AuthApi.session()`) em frontend/src/app/core/auth/session.store.ts
- [X] T032 [P] Testes de `authGuard`/`guestGuard` (redirecionamentos de [contracts/routes.md](contracts/routes.md)) em frontend/src/app/core/auth/auth.guards.spec.ts
- [X] T033 Implementar guards funcionais retornando `UrlTree` em frontend/src/app/core/auth/auth.guards.ts
- [X] T034 [P] Testes do interceptor: 401 em rota protegida limpa sessão e navega a `/login`; 401 de `/api/auth/session` e `/api/auth/login` não redireciona, em frontend/src/app/core/auth/unauthorized.interceptor.spec.ts
- [X] T035 Implementar interceptor funcional em frontend/src/app/core/auth/unauthorized.interceptor.ts
- [X] T036 Configurar `provideHttpClient(withXsrfConfiguration({cookieName:'XSRF-TOKEN', headerName:'X-XSRF-TOKEN'}), withInterceptors([...]))` e `provideAppInitializer(() => inject(SessionStore).load())` em frontend/src/app/app.config.ts
- [X] T037 [P] Criar componente do logo "Luzichat" + ícone de ondas verde (SVG inline) com teste em frontend/src/app/shared/logo/logo.ts, frontend/src/app/shared/logo/logo.html, frontend/src/app/shared/logo/logo.scss, frontend/src/app/shared/logo/logo.spec.ts
- [X] T038 [P] Criar layout centralizado de formulários de autenticação (largura máx. 360 px, logo acima, `<ng-content>`) com teste em frontend/src/app/shared/auth-card/auth-card.ts, frontend/src/app/shared/auth-card/auth-card.html, frontend/src/app/shared/auth-card/auth-card.scss, frontend/src/app/shared/auth-card/auth-card.spec.ts
- [X] T039 Substituir o placeholder do Angular por apenas `<router-outlet />` e remover o `title` em frontend/src/app/app.html, frontend/src/app/app.scss e frontend/src/app/app.ts
- [X] T040 ⚠️ **Pedir aprovação explícita ao proprietário** antes de alterar frontend/src/app/app.spec.ts (o teste "should render title" valida o placeholder removido em T039 — requisito mudou). Só após aprovação: remover esse caso e manter "should create the app"

**Checkpoint**: banco + allowlist + segurança + sessão no frontend prontos

---

## Phase 3: User Story 0 - Primeiro acesso (Priority: P1) 🎯 MVP

**Goal**: e-mail autorizado obtém a senha temporária num modal e cria a sua senha

**Independent Test**: com `user1@example.com` não confirmado, pedir a senha temporária, copiá-la, criar a nova senha e verificar que ela fica gravada e a temporária deixa de valer

### Tests for User Story 0 ⚠️

- [X] T041 [P] [US0] Teste unitário do gerador (12 caracteres, alfabeto sem `0 O 1 l I`, valores distintos) em backend/src/test/java/com/luuizfernando/backend/auth/TemporaryPasswordGeneratorTest.java
- [X] T042 [P] [US0] Testes unitários de `AuthService.firstAccess`/`changePassword` (mocks de repositório, encoder, política) em backend/src/test/java/com/luuizfernando/backend/auth/AuthServiceFirstAccessTest.java
- [X] T043 [P] [US0] Teste de integração de `POST /api/auth/first-access`: 200 com `Cache-Control: no-store` e marca `authorized_user.email_confirmed`; 400; 404 (fora da lista e `authorized_user.active=false`); 409; após reset manual (`email_confirmed=false`) nova senha invalida a anterior; e-mail com maiúsculas/espaços nas pontas é reconhecido — em backend/src/test/java/com/luuizfernando/backend/auth/FirstAccessIT.java
- [X] T044 [P] [US0] Teste de integração de `POST /api/auth/password`: 204 grava `authorized_user.password_hash` e zera `authorized_user.temporary_password_hash`/`authorized_user.temporary_password_created_at`; 400 `VALIDATION_ERROR` (nova < 8 ou > 128); 400 `INVALID_TEMPORARY_PASSWORD` (errada, já usada, inexistente); 423 após 5 erros; e-mail com maiúsculas/espaços nas pontas é reconhecido — em backend/src/test/java/com/luuizfernando/backend/auth/ChangePasswordIT.java
- [X] T045 [P] [US0] Testes da página de primeiro acesso (validação, envio, abre modal em 200, mensagens de 404/409/erro de rede, carregamento) em frontend/src/app/features/first-access/first-access-page.spec.ts
- [X] T046 [P] [US0] Testes do modal (exibe senha, não fecha por Esc/backdrop, "Copiar senha" sucesso/falha via mock de `Clipboard`, "Já copiei, continuar" fecha) em frontend/src/app/features/first-access/temporary-password-dialog.spec.ts
- [X] T047 [P] [US0] Testes da página de troca de senha (3 campos, mínimo 8, confirmação igual, mostrar/ocultar, 204 → `/login` com e-mail no state, `INVALID_TEMPORARY_PASSWORD`, `ACCOUNT_LOCKED`, sem e-mail no state → `/primeiro-acesso`) em frontend/src/app/features/change-password/change-password-page.spec.ts

### Implementation for User Story 0

- [X] T048 [P] [US0] Implementar gerador com `SecureRandom` em backend/src/main/java/com/luuizfernando/backend/auth/TemporaryPasswordGenerator.java (research R5)
- [X] T049 [P] [US0] Criar records `FirstAccessRequest` (`@Email @NotBlank`), `FirstAccessResponse`, `ChangePasswordRequest` (`newPassword` 8–128; `toString` sem senhas) em backend/src/main/java/com/luuizfernando/backend/auth/dto/FirstAccessRequest.java, backend/src/main/java/com/luuizfernando/backend/auth/dto/FirstAccessResponse.java e backend/src/main/java/com/luuizfernando/backend/auth/dto/ChangePasswordRequest.java
- [X] T050 [US0] Implementar `AuthService.firstAccess` (normaliza e-mail com `trim` + minúsculas, como em T059; lock pessimista; regras de estado de data-model.md; grava `authorized_user.temporary_password_hash`, `authorized_user.temporary_password_created_at`, `authorized_user.email_confirmed`) e `AuthService.changePassword` (mesma normalização de e-mail; usa `LoginAttemptPolicy`) em backend/src/main/java/com/luuizfernando/backend/auth/AuthService.java
- [X] T051 [US0] Adicionar `POST /api/auth/first-access` (com `Cache-Control: no-store`) e `POST /api/auth/password` em backend/src/main/java/com/luuizfernando/backend/auth/AuthController.java
- [X] T052 [US0] Implementar modal (`MatDialog`, `disableClose`, senha monoespaçada selecionável, `Clipboard`, `MatSnackBar`, textos de [contracts/routes.md](contracts/routes.md)) em frontend/src/app/features/first-access/temporary-password-dialog.ts, .html e .scss
- [X] T053 [US0] Implementar página "Primeiro acesso" (form reativo, `mat-form-field` outline, link "Voltar ao login", abre modal e navega a `/alterar-senha` com `state: { email }`) em frontend/src/app/features/first-access/first-access-page.ts, .html e .scss
- [X] T054 [US0] Implementar página "Crie sua senha" (e-mail somente leitura, validador de confirmação, olho em cada campo, sucesso → `/login` com `state: { email }` e snackbar) em frontend/src/app/features/change-password/change-password-page.ts, .html e .scss
- [X] T055 [US0] Registrar rotas `/primeiro-acesso` e `/alterar-senha` (lazy `loadComponent`, `guestGuard`) em frontend/src/app/app.routes.ts

**Checkpoint**: primeiro acesso completo e testado

---

## Phase 4: User Story 1 - Login (Priority: P1) 🎯 MVP

**Goal**: usuário com senha entra pela tela de login fiel à referência

**Independent Test**: com usuário de teste que já tem `authorized_user.password_hash`, entrar com e-mail/senha corretos (sessão criada) e errados (mensagem genérica, senha limpa)

### Tests for User Story 1 ⚠️

- [X] T056 [P] [US1] Teste de integração de `POST /api/auth/login`: 200 com `AuthUser` e novo cookie de sessão (ID muda); 401 para e-mail inexistente, `authorized_user.active=false`, sem `authorized_user.password_hash`, senha errada e senha temporária; 400; 423 após 5 falhas e liberação após 15 min (Clock de teste); sucesso zera `authorized_user.failed_login_attempts`; `GET /session` retorna o usuário depois — em backend/src/test/java/com/luuizfernando/backend/auth/LoginIT.java
- [X] T057 [P] [US1] Testes da página de login (campos e textos de [contracts/routes.md](contracts/routes.md), validação, olho com aria, Enter envia, spinner e bloqueio de duplo clique, mensagens por código, senha limpa em erro, e-mail preenchido via state, links "Primeiro acesso" e "Esqueceu a senha?" com snackbar, sucesso → `/` com `replaceUrl`) em frontend/src/app/features/login/login-page.spec.ts

### Implementation for User Story 1

- [X] T058 [P] [US1] Criar record `LoginRequest` (`@Email @NotBlank`, `toString` sem senha) em backend/src/main/java/com/luuizfernando/backend/auth/dto/LoginRequest.java
- [X] T059 [US1] Implementar `AuthService.login` (normaliza e-mail; verifica bloqueio via `LoginAttemptPolicy`; autentica via `AuthenticationManager`; nunca aceita a senha temporária) em backend/src/main/java/com/luuizfernando/backend/auth/AuthService.java
- [X] T060 [US1] Adicionar `POST /api/auth/login` salvando o `SecurityContext` no `SecurityContextRepository` e trocando o ID da sessão em backend/src/main/java/com/luuizfernando/backend/auth/AuthController.java
- [X] T061 [US1] Implementar página de login fiel a [assets/login-reference.png](assets/login-reference.png) (`auth-card`, `mat-form-field` outline, `matButton="filled"` em pílula com `mat-progress-spinner`, `SessionStore.setUser` no sucesso) em frontend/src/app/features/login/login-page.ts, .html e .scss
- [X] T062 [US1] Registrar rota `/login` (lazy, `guestGuard`) em frontend/src/app/app.routes.ts (a navegação para `/` após o login é verificada em T057 com o `Router` simulado; a rota `/` só existe a partir de T078)

**Checkpoint**: US0 + US1 = MVP — usuário autorizado cria senha e entra

---

## Phase 5: User Story 2 - Tela inicial (Priority: P2)

**Goal**: layout de quatro regiões inspirado em [assets/home-reference.png](assets/home-reference.png), com dados do usuário logado

**Independent Test**: com `SessionStore` contendo um usuário de teste, a rota `/` mostra as quatro regiões, o rodapé com nome/@/iniciais e troca de canal ao clicar

### Tests for User Story 2 ⚠️

- [X] T063 [P] [US2] Testes do `WorkspaceStore` (canal inicial `geral`, `selectChannel`, `selectedChannel` computado) em frontend/src/app/features/home/workspace.store.spec.ts
- [X] T064 [P] [US2] Testes do avatar (iniciais, cor, indicador online/offline) em frontend/src/app/shared/avatar/avatar.spec.ts
- [X] T065 [P] [US2] Testes da barra lateral (salas de voz com estado/duração/participantes, canais com badge só quando `TextChannel.unreadCount` > 0, clique emite seleção e destaca, painel de chamada inerte, rodapé com usuário do `SessionStore`) em frontend/src/app/features/home/channel-sidebar/channel-sidebar.spec.ts
- [X] T066 [P] [US2] Testes da área central (cabeçalho com nome/tópico do canal, separador "Hoje", mensagens `Message.kind='text'` e aviso `Message.kind='system'`, composer "Mensagem para #canal" sem envio real) em frontend/src/app/features/home/channel-view/channel-view.spec.ts
- [X] T067 [P] [US2] Testes da coluna de membros (grupos "Online N"/"Offline N" por `Member.status`, atividade) em frontend/src/app/features/home/member-list/member-list.spec.ts
- [X] T068 [P] [US2] Teste da página (quatro regiões presentes; nenhum controle chama `navigator.mediaDevices`) em frontend/src/app/features/home/home-page.spec.ts

### Implementation for User Story 2

- [X] T069 [P] [US2] Criar modelos com uniões derivadas de `as const` para `Member.color`, `Member.status`, `VoiceRoom.state`, `Message.kind` e campos `Workspace.*`, `VoiceRoom.screenShare`, `TextChannel.unreadCount`, `Message.sentAt` conforme data-model.md em frontend/src/app/features/home/data/workspace.models.ts
- [X] T070 [US2] Criar conteúdo ilustrativo (grupo "Galera da Facul", GF/CS/FA, salas Estudos em grupo/Jogatina/Lobby/Cinema de sexta, canais geral/links-e-memes/estudos, mensagens e membros da referência) em frontend/src/app/features/home/data/mock-workspace.ts
- [X] T071 [US2] Implementar `WorkspaceStore` (signals, `providedIn` da rota) em frontend/src/app/features/home/workspace.store.ts
- [X] T072 [P] [US2] Implementar avatar em frontend/src/app/shared/avatar/avatar.ts, .html e .scss
- [X] T073 [P] [US2] Implementar coluna de servidores (logo, GF/CS/FA, botão "+", `matTooltip`) em frontend/src/app/features/home/server-rail/server-rail.ts, .html e .scss
- [X] T074 [US2] Implementar barra lateral (cabeçalho do grupo, "Salas de voz" com `mat-card`, "Canais de texto" com `mat-nav-list` + `matBadge`, painel "Transmitindo sua tela" com Câmera/Tela/Sair inertes, rodapé com avatar, nome, @, microfone/fone/configurações e `mat-menu` do usuário) em frontend/src/app/features/home/channel-sidebar/channel-sidebar.ts, .html e .scss
- [X] T075 [P] [US2] Implementar área central (`mat-toolbar`, notificações/membros/busca, mensagens agrupadas por dia, aviso de transmissão com "Assistir", composer inerte) em frontend/src/app/features/home/channel-view/channel-view.ts, .html e .scss
- [X] T076 [P] [US2] Implementar coluna de membros em frontend/src/app/features/home/member-list/member-list.ts, .html e .scss
- [X] T077 [US2] Implementar página com CSS Grid `72px 260px 1fr 240px` e ocultação < 1024 px (membros) e < 768 px (barra lateral) em frontend/src/app/features/home/home-page.ts, .html e .scss (FR-021)
- [X] T078 [US2] Registrar rota `''` (lazy, `authGuard`) e o curinga `**` → `''` em frontend/src/app/app.routes.ts

**Checkpoint**: tela inicial navegável após login

---

## Phase 6: User Story 3 - Sessão protegida e saída (Priority: P3)

**Goal**: sessão persiste a recarregar, reabrir o navegador e reiniciar o backend, sem expiração (expiração fica para o futuro), e o usuário pode sair

**Independent Test**: logar, recarregar (continua), reiniciar o backend (continua), sair (volta ao login; "voltar" não reabre `/`)

### Tests for User Story 3 ⚠️

- [X] T079 [P] [US3] Teste de integração: sessão gravada em `SPRING_SESSION` sem expiração (`MAX_INACTIVE_INTERVAL` negativo, não removida pela limpeza periódica); `POST /api/auth/logout` → 204, cookie removido, `GET /session` seguinte → 401; logout sem sessão → 401 — em backend/src/test/java/com/luuizfernando/backend/auth/LogoutAndSessionIT.java
- [X] T080 [P] [US3] Teste do menu do usuário: "Sair" chama `AuthApi.logout`, limpa `SessionStore` e navega a `/login` com `replaceUrl` em frontend/src/app/features/home/channel-sidebar/user-menu.spec.ts
- [X] T081 [P] [US3] Teste de roteamento ponta a ponta com `RouterTestingHarness` (sem sessão `/` → `/login`; com sessão `/login` → `/`; sessão carregada no initializer mantém `/` após "recarregar") em frontend/src/app/app.routes.spec.ts

### Implementation for User Story 3

- [X] T082 [US3] Adicionar `POST /api/auth/logout` (invalida sessão, limpa `SecurityContext`, expira cookie) em backend/src/main/java/com/luuizfernando/backend/auth/AuthController.java
- [X] T083 [US3] Ligar a opção "Sair" do `mat-menu` do rodapé ao logout em frontend/src/app/features/home/channel-sidebar/channel-sidebar.ts e .html

**Checkpoint**: todas as histórias funcionais

---

## Phase 7: Ambiente Docker (FR-030) & Polish

**Purpose**: subir tudo com um comando, documentação e validação final

- [X] T084 [P] Criar Dockerfile multi-stage (`eclipse-temurin:25-jdk` com `./mvnw -B package -DskipTests` → `eclipse-temurin:25-jre`, usuário não-root, `EXPOSE 8080`) e .dockerignore em backend/Dockerfile e backend/.dockerignore
- [X] T085 [P] Criar nginx.conf (fallback SPA para `index.html`, `location /api/` → `http://backend:8080`, header `X-Robots-Tag: noindex, nofollow`, sem expor `/actuator`) em frontend/nginx.conf
- [X] T086 [P] Criar Dockerfile multi-stage (`node:24-alpine` com `npm ci && npm run build` → `nginx:alpine` copiando `dist/frontend/browser` e nginx.conf) e .dockerignore em frontend/Dockerfile e frontend/.dockerignore
- [X] T087 Criar docker-compose.yml com serviços `db` (`postgres:18-alpine`, volume nomeado, healthcheck `pg_isready`, sem porta publicada), `backend` (env do `.env`, `depends_on: db: service_healthy`, healthcheck em `/actuator/health`, sem porta publicada) e `frontend` (`depends_on: backend: service_healthy`, `${LUZICHAT_HTTP_PORT:-8082}:80`) em docker-compose.yml (research R9)
- [X] T088 [P] Escrever README da raiz: propósito, estrutura do monorepo, `cp .env.example .env`, `docker compose up --build`, desenvolvimento local (ng serve + proxy + mvnw), lista de features, aviso de sigilo dos e-mails em README.md
- [X] T089 [P] Criar backend/README.md: setup, variáveis ([contracts/environment.md](contracts/environment.md)), migrations, endpoints, `./mvnw verify`, e comando SQL do administrador para liberar novo primeiro acesso (`UPDATE authorized_user SET email_confirmed = false WHERE email = '<email>';`)
- [X] T090 [P] Reescrever frontend/README.md: telas, rotas, tema Material, proxy, `npm test`, `npm run build`
- [X] T091 Rodar `./mvnw verify` em backend/ e `npm test -- --watch=false` + `npm run build` em frontend/ (sem erro de budget; dividir estilos se algum componente passar de 4 kB)
- [X] T092 Executar os 17 passos de [quickstart.md](quickstart.md) com `docker compose up --build` e medir no painel Performance do DevTools que a tela inicial fica completa em até 2 s após o login (SC-004)
- [X] T093 Verificar sigilo: `git status` não lista `.env`; `git grep` pela parte local de cada e-mail real não retorna nada; nenhum log do backend imprime e-mails da allowlist ou senhas (conferir .gitignore e backend/src/main/java/com/luuizfernando/backend/migration/AuthorizedUsersMigration.java)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)** → **Foundational (Phase 2)** → histórias → **Phase 7**
- T040 bloqueado por aprovação do proprietário (não bloqueia as demais tarefas, mas a suíte do frontend só fica verde depois dela)

### User Story Dependencies

- **US0 (P1)**: depende só da Fase 2
- **US1 (P1)**: depende só da Fase 2 (testes criam usuário com senha direto no banco); no fluxo real usa senhas criadas pela US0
- **US2 (P2)**: depende só da Fase 2 (testes usam `SessionStore` preenchido); no fluxo real chega-se a ela pela US1
- **US3 (P3)**: depende de US2 (menu do rodapé, T074) e de US1 (para o teste de backend criar sessão)
- **Phase 7**: T087 depende de T084–T086; T091–T093 dependem de tudo

### Within Each Story

- Testes primeiro (devem falhar) → DTOs/modelos → serviço → controller/página → rotas
- Tarefas que editam o mesmo arquivo (`AuthController.java`, `AuthService.java`, `app.routes.ts`) são sequenciais entre histórias

### Parallel Opportunities

- Setup: T002–T006 em paralelo
- Foundational: T009, T012/T013, T017, T018, T020 em paralelo no backend; T027, T028, T030, T032, T034, T037, T038 em paralelo no frontend; backend e frontend da Fase 2 são independentes entre si
- Após a Fase 2: backend da US0/US1 e frontend da US2 podem andar em paralelo

---

## Parallel Example: User Story 0

```bash
# Testes juntos:
Task: "TemporaryPasswordGeneratorTest em backend/src/test/java/.../auth/TemporaryPasswordGeneratorTest.java"
Task: "FirstAccessIT em backend/src/test/java/.../auth/FirstAccessIT.java"
Task: "ChangePasswordIT em backend/src/test/java/.../auth/ChangePasswordIT.java"
Task: "first-access-page.spec.ts / temporary-password-dialog.spec.ts / change-password-page.spec.ts"

# Implementação paralela:
Task: "TemporaryPasswordGenerator.java"
Task: "DTOs em backend/src/main/java/.../auth/dto/"
```

## Parallel Example: User Story 2

```bash
Task: "avatar (T072)"
Task: "server-rail (T073)"
Task: "channel-view (T075)"
Task: "member-list (T076)"
```

---

## Implementation Strategy

### MVP First (US0 + US1)

1. Fase 1 + Fase 2
2. US0 (primeiro acesso) → validar
3. US1 (login) → validar: usuário autorizado cria senha e entra
4. Parar e demonstrar

### Incremental Delivery

1. MVP (US0 + US1)
2. US2 → tela inicial
3. US3 → logout e sessão persistente validados
4. Fase 7 → `docker compose up` + READMEs + quickstart

---

## Notes

- Nunca alterar testes para fazê-los passar; falha → corrigir o código (CLAUDE.md / Constituição IV)
- TypeScript sem `any`; `import type` separado; tipos inferidos quando possível
- Commits apenas quando o proprietário pedir; conferir T093 antes de qualquer commit
