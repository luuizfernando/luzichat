# Implementation Plan: Tela de Login e Tela Inicial Pós-Login

**Branch**: `001-login-home-screen` | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-login-home-screen/spec.md`

## Summary

Entregar o acesso ao Luzichat com autenticação real e a primeira tela autenticada:

- **Backend (Spring Boot 4.2 / Java 25)**: lista de usuários autorizados aplicada por uma migration
  Java repetível do Flyway, que lê os e-mails de uma variável de ambiente (nunca versionada);
  endpoints REST de primeiro acesso (gera senha temporária e marca o e-mail como confirmado), troca
  de senha, login, logout e sessão atual; sessão em cookie `HttpOnly` persistida no PostgreSQL
  (Spring Session JDBC), sem expiração nesta feature (expiração fica para o futuro); CSRF para SPA; bloqueio após 5
  falhas em 15 min.
- **Frontend (Angular 21 + Angular Material 21)**: telas de login (fiel à referência), primeiro
  acesso (com modal da senha temporária e botão copiar), alteração de senha (3 campos) e tela
  inicial em quatro regiões inspirada no Discord, com conteúdo ilustrativo e dados reais do
  usuário logado.
- **Infra**: `docker-compose.yml` na raiz com PostgreSQL, backend e frontend (Nginx servindo o
  build e encaminhando `/api` ao backend), tudo num único endereço; segredos e e-mails num `.env`
  ignorado pelo git.

## Technical Context

**Language/Version**: Java 25 (backend) · TypeScript ~5.9 strict + Angular 21.2 (frontend)

**Primary Dependencies**: Backend — Spring Boot 4.2 (webmvc, security, data-jpa, validation, flyway, actuator), **+ `spring-session-jdbc`** (novo). Frontend — `@angular/material`/`@angular/cdk` 21 (design system, `Clipboard`, `MatDialog`), `@angular/router`, `@angular/forms`, `HttpClient`

**Storage**: PostgreSQL 18 (tabelas `authorized_user` e de sessão do Spring Session), migrations Flyway

**Testing**: Backend — JUnit 5, Spring Boot Test, MockMvc, Spring Security Test, Testcontainers (PostgreSQL). Frontend — Vitest via `ng test`, TestBed, harnesses do Angular Material, `HttpTestingController`

**Target Platform**: Navegadores desktop modernos; contêineres Linux via Docker Compose

**Project Type**: Aplicação web em monorepo (`frontend/` + `backend/`) + orquestração na raiz

**Performance Goals**: tela inicial completa em ≤ 2 s após login (SC-004); respostas de autenticação percebidas como imediatas (< 1 s, dominadas pelo custo do hash de senha)

**Constraints**: nenhum e-mail autorizado em arquivo versionado (FR-029); sem `any` no frontend; budget de estilo por componente 4 kB (aviso) / 8 kB (erro); sessão só por cookie `HttpOnly` (nada sensível em `localStorage`)

**Scale/Scope**: poucos usuários (grupo de amigos); 4 telas; 5 endpoints REST; 1 tabela de domínio

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Avaliação | Status |
|-----------|-----------|--------|
| I. Uso Privado e Acesso Restrito (v1.2.0) | Sem cadastro aberto: só e-mails da allowlist (migration a partir de `.env`). Todos os endpoints exigem sessão, exceto exatamente os listados nas exceções do Princípio I (`GET /api/auth/session`, `POST /api/auth/first-access`, `POST /api/auth/password`, `POST /api/auth/login` e os arquivos estáticos do frontend); `/actuator/health` fica só na rede interna do compose; nenhum deles devolve dados de domínio — só a senha temporária de um e-mail autorizado e não confirmado, ou o próprio usuário da sessão. `robots.txt` + `noindex` + `X-Robots-Tag`. Segredos e e-mails só em `.env` (gitignored); `.env.example` com placeholders. Cookie `Secure` configurável para HTTPS. | ✅ |
| II. Compartilhamento de Tela em Primeiro Lugar | Tela inicial reserva salas de voz, prévia de transmissão e controles Câmera/Tela/Sair; nada de mídia é implementado. Nenhuma decisão degrada WebRTC futuro (mesma origem facilita WSS depois). | ✅ |
| III. Monorepo com Frontend e Backend Separados | Cada projeto com build/teste/Dockerfile próprios; comunicação apenas pelo contrato REST em [contracts/auth-api.md](contracts/auth-api.md). `docker-compose.yml` na raiz só orquestra. | ✅ |
| IV. Toda Feature Coberta por Testes | Backend: unitários (gerador de senha, serviço de autenticação, bloqueio, migration de allowlist) + integração com Testcontainers/MockMvc para todos os endpoints, CSRF e 401. Frontend: componentes, serviços, guards, interceptor e fluxo completo. | ✅ |
| V. Toda Feature Documentada em README | Atualizar `README.md` (raiz: propósito, estrutura, `docker compose up`, features), `backend/README.md` (novo: env vars, migrations, como liberar novo primeiro acesso) e `frontend/README.md`. | ✅ |
| Restrições técnicas | Angular TS estrito sem `any`; Spring Boot com REST; YAGNI: sem Redis, sem serviço de e-mail, sessão no próprio PostgreSQL. HTTPS fica a cargo do proxy de implantação (fora do escopo local). | ✅ |

**Re-check pós-design (Fase 1)**: o design final não adiciona endpoints públicos além dos de
autenticação, não persiste segredos no repositório e mantém frontend/backend acoplados só pelo
contrato. ✅ Nenhum desvio — Complexity Tracking vazio.

## Project Structure

### Documentation (this feature)

```text
specs/001-login-home-screen/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── auth-api.md      # API REST de autenticação
│   ├── routes.md        # Rotas do frontend, guards e textos fixos
│   └── environment.md   # Variáveis de ambiente / .env
├── assets/
├── checklists/
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
.env.example                       # placeholders (user1@example.com, ...) — versionado
.gitignore                         # novo: ignora .env
docker-compose.yml                 # db + backend + frontend
README.md

backend/
├── Dockerfile                     # multi-stage: JDK 25 + mvnw → JRE 25
├── pom.xml                        # + spring-session-jdbc
└── src/
    ├── main/java/com/luuizfernando/backend/
    │   ├── auth/
    │   │   ├── AuthController.java          # /api/auth/*
    │   │   ├── AuthService.java             # primeiro acesso, troca de senha, login, bloqueio
    │   │   ├── TemporaryPasswordGenerator.java
    │   │   ├── LoginAttemptPolicy.java      # 5 falhas / 15 min (usa Clock)
    │   │   ├── dto/                         # records de request/response
    │   │   └── AuthExceptionHandler.java    # erros → JSON { code, message }
    │   ├── user/
    │   │   ├── AuthorizedUser.java          # entidade JPA
    │   │   ├── AuthorizedUserRepository.java
    │   │   └── UserProfileFactory.java      # nome, @handle, iniciais a partir do e-mail
    │   ├── security/
    │   │   ├── SecurityConfig.java          # rotas públicas, CSRF SPA, sessão, 401 JSON
    │   │   └── AuthorizedUserDetailsService.java
    │   ├── migration/
    │   │   └── AuthorizedUsersMigration.java # JavaMigration repetível (lê LUZICHAT_AUTHORIZED_EMAILS)
    │   └── config/ClockConfig.java
    ├── main/resources/
    │   ├── application.yaml
    │   └── db/migration/
    │       ├── V1__create_authorized_user.sql
    │       └── V2__create_spring_session.sql
    └── test/java/com/luuizfernando/backend/
        ├── auth/                            # unitários + AuthControllerIT (Testcontainers)
        ├── migration/AuthorizedUsersMigrationIT.java
        └── security/SecurityConfigIT.java

frontend/
├── Dockerfile                     # multi-stage: node build → nginx
├── nginx.conf                     # SPA fallback, proxy /api, X-Robots-Tag
├── proxy.conf.json                # ng serve → backend local
├── public/robots.txt
└── src/
    ├── index.html / styles.scss / _theme-colors.scss
    └── app/
        ├── app.config.ts          # provideHttpClient(withXsrfConfiguration, interceptors), provideAppInitializer
        ├── app.routes.ts
        ├── core/auth/
        │   ├── auth.models.ts     # AuthUser, ApiError, códigos
        │   ├── auth-api.ts        # chamadas HTTP do contrato
        │   ├── session.store.ts   # signal<AuthUser | null>, carrega /session no início
        │   ├── auth.guards.ts     # authGuard, guestGuard
        │   └── unauthorized.interceptor.ts  # 401 → limpa sessão e vai ao login
        ├── shared/ (logo, avatar, auth-card)
        └── features/
            ├── login/
            ├── first-access/      # página + temporary-password-dialog
            ├── change-password/
            └── home/ (server-rail, channel-sidebar, channel-view, member-list, data/, workspace.store.ts)
```

**Structure Decision**: monorepo existente (`frontend/` + `backend/`) com arquivos de orquestração
na raiz. Backend organizado por domínio (`auth`, `user`, `security`, `migration`); frontend em
`core/`, `shared/`, `features/`.

## Observação sobre testes existentes

`frontend/src/app/app.spec.ts` verifica o texto "Hello, frontend" da página placeholder, que esta
feature remove. Pela regra do projeto, alterar ou remover esse teste **exige aprovação explícita
do proprietário**; a tarefa correspondente deve pedir confirmação antes. O
`BackendApplicationTests` (context load) passará a depender da variável de e-mails autorizados —
será fornecida pela configuração de teste, sem alterar o teste.

## Complexity Tracking

Sem violações da constituição.
