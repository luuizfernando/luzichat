# Research: Tela de Login e Tela Inicial Pós-Login

Nenhum item do Technical Context ficou como NEEDS CLARIFICATION.

## R1. Allowlist de e-mails sem versionar os e-mails

- **Decision**: migration **Java repetível** do Flyway (`AuthorizedUsersMigration`, bean Spring que
  implementa `JavaMigration` com `getVersion() == null`). Ela lê `LUZICHAT_AUTHORIZED_EMAILS`
  (lista separada por vírgula), normaliza (`trim` + minúsculas), valida o formato e faz upsert em
  `authorized_user` com `PreparedStatement`: e-mails presentes ficam `active = true`; os que saíram
  da lista ficam `active = false` (sem apagar dados). `getChecksum()` devolve o hash da lista
  normalizada, então a migration é reaplicada sempre que a lista muda. Lista vazia ou com e-mail
  inválido → falha de inicialização com mensagem clara (sem ecoar a lista).
- **Rationale**: atende "migration que cria e especifica os usuários" sem colocar e-mails no SQL
  versionado; `PreparedStatement` evita injeção; o histórico do Flyway guarda só descrição e
  checksum, nunca os e-mails.
- **Alternatives considered**: (a) placeholders em SQL (`${authorized_emails}`) — risco de quebra
  com aspas e de injeção; (b) migration versionada com os e-mails — viola FR-029; (c) script manual
  fora do Flyway — não é "migration".

## R2. Sessão

- **Decision**: sessão de servidor via **Spring Session JDBC** no PostgreSQL; cookie `LUZICHAT_SESSION`
  `HttpOnly`, `SameSite=Lax`, `Secure` configurável (`LUZICHAT_COOKIE_SECURE`), `max-age` de 400
  dias (limite máximo aceito pelos navegadores), e sessão **sem expiração por inatividade**
  (`maxInactiveInterval` negativo no Spring Session; confirmar em teste que a linha em
  `SPRING_SESSION` não é removida pela limpeza periódica). A sessão só termina no logout.
  Expiração por tempo/inatividade fica **a fazer futuramente**. Tabelas criadas por migration
  versionada (`V2__create_spring_session.sql`), com `spring.session.jdbc.initialize-schema=never`.
  Login troca o ID da sessão (proteção contra fixação).
- **Rationale**: FR-012 (persistir ao recarregar, ao reabrir o navegador e a reinício do backend)
  sem adicionar infraestrutura (Redis); nada sensível no `localStorage`.
- **Alternatives considered**: JWT em `localStorage` (exposto a XSS, revogação difícil); sessão em
  memória (perdida a cada deploy/reinício).

## R3. CSRF com SPA na mesma origem

- **Decision**: Spring Security `csrf(csrf -> csrf.spa())` — confirmado: o Spring Security 7.2
  (no repositório Maven local) traz `CsrfConfigurer.spa()` / `SpaCsrfTokenRequestHandler` (cookie `XSRF-TOKEN` legível + header
  `X-XSRF-TOKEN`); o frontend usa `provideHttpClient(withXsrfConfiguration(...))`, que envia o
  header automaticamente em requisições mutáveis relativas. O primeiro `GET /api/auth/session`
  garante que o cookie exista antes de qualquer POST.
- **Rationale**: sessão por cookie exige CSRF; Nginx + `/api` na mesma origem torna o padrão
  trivial e sem CORS.

## R4. Login, logout e respostas 401

- **Decision**: endpoints próprios em `AuthController` usando `AuthenticationManager` +
  `SecurityContextRepository` (salvamento explícito, padrão Spring Security 6+/7). Sem form login
  nem redirects: `AuthenticationEntryPoint` responde 401 JSON. Logout invalida a sessão e apaga o
  cookie (204).
- **Alternatives considered**: `formLogin()` — orientado a redirects HTML, ruim para SPA.

## R5. Senhas

- **Decision**: `PasswordEncoderFactories.createDelegatingPasswordEncoder()` (bcrypt) para a senha
  definitiva **e** para a senha temporária. Senha temporária: 12 caracteres de um alfabeto sem
  ambíguos (sem `0/O/1/l/I`), gerada com `SecureRandom`. Nova senha: mínimo 8, máximo 128
  caracteres. Nenhuma senha é registrada em log (DTOs com `toString` que omite a senha).
- **Rationale**: FR-014; senha temporária forte o bastante para tornar adivinhação inviável.

## R6. Bloqueio por tentativas

- **Decision**: colunas `failed_login_attempts` e `locked_until` em `authorized_user`; 5 falhas
  consecutivas (login **ou** senha temporária errada na troca) bloqueiam por 15 min; sucesso zera.
  E-mails inexistentes recebem sempre `INVALID_CREDENTIALS`. `Clock` injetável para testes.
- **Alternatives considered**: tabela separada de tentativas — desnecessária para poucos usuários.

## R7. Primeiro acesso

- **Decision**: `POST /api/auth/first-access` é transacional com lock pessimista na linha do
  usuário: se autorizado, ativo e não confirmado → gera senha temporária, grava o hash, marca
  `email_confirmed = true`, devolve a senha em texto **uma única vez**. Já confirmado → 409.
  Não autorizado/inativo → 404. Resposta com `Cache-Control: no-store`.
- **Rationale**: o lock evita duas abas gerando duas senhas; `no-store` evita cache da senha.
- **Risco aceito — bloqueio revela e-mail** (spec, Assumptions): só e-mails da lista acumulam
  falhas, então `ACCOUNT_LOCKED` indica que o e-mail existe; coerente com o `NOT_AUTHORIZED` do
  primeiro acesso.
- **Nota de risco aceita** (spec): quem souber um e-mail autorizado antes do dono pode concluir o
  primeiro acesso; mitigação é a marca de confirmação + intervenção do administrador.

## R8. Nome de exibição, @ e iniciais

- **Decision**: derivados da parte local do e-mail no momento do upsert (`joao.silva@x` →
  "Joao Silva", `@joao.silva`, "JS"; uma palavra → 2 primeiras letras). Colunas `display_name` e
  `handle` não são sobrescritas se já existirem, permitindo ajuste manual no banco.

## R9. Docker Compose

- **Decision**: `docker-compose.yml` na raiz com três serviços:
  - `db`: `postgres:18-alpine`, volume nomeado, `healthcheck` com `pg_isready`, sem porta publicada.
  - `backend`: build de `backend/Dockerfile` (estágio `eclipse-temurin:25-jdk` com `./mvnw package
    -DskipTests`; runtime `eclipse-temurin:25-jre`, usuário não-root), `depends_on: db
    (service_healthy)`, variáveis do `.env`, healthcheck no actuator `/actuator/health`, sem porta
    publicada.
  - `frontend`: build de `frontend/Dockerfile` (estágio `node:24-alpine` com `npm ci && npm run
    build`; runtime `nginx:alpine`), `nginx.conf` com fallback SPA, `location /api/` →
    `http://backend:8080`, header `X-Robots-Tag: noindex, nofollow`; única porta publicada
    (`${LUZICHAT_HTTP_PORT:-8082}:80`).
- **Rationale**: FR-030 / SC-009; mesma origem elimina CORS; só o Nginx fica exposto.
- **Desenvolvimento local**: `ng serve` com `proxy.conf.json` (`/api` → `http://localhost:8080`),
  backend via `./mvnw spring-boot:run` e banco do compose (perfil/porta opcional documentada).

## R10. Frontend — Material e estado

- **Tema**: `mat.theme()` escuro, paleta primária gerada por `ng generate
  @angular/material:theme-color` a partir do verde da referência (≈ `#5BE3A0`), Roboto, overrides
  de superfícies (fundo ≈ `#1D1E21`, painéis ≈ `#232428`) e botão "Entrar" em pílula.
- **Componentes**: `mat-form-field appearance="outline"` em todos os formulários; `MatDialog`
  (`disableClose: true`) para a senha temporária, com `cdkCopyToClipboard`/`Clipboard` e
  `MatSnackBar` de confirmação; `mat-nav-list`, `matBadge`, `mat-menu`, `mat-toolbar`,
  `matTooltip` na tela inicial (detalhe por região como na versão anterior deste documento).
- **Estado**: `SessionStore` com `signal<AuthUser | null>` carregado por `provideAppInitializer`
  chamando `GET /api/auth/session`; guards funcionais leem o signal; interceptor transforma 401
  em limpeza de sessão + `/login`. Componentes `OnPush`, `input()`/`output()`, zoneless.
- **Passagem de dados entre telas**: o e-mail segue da tela de primeiro acesso para a de troca de
  senha e desta para o login via `router.navigate(..., { state: { email } })`; a senha temporária
  **nunca** é passada por estado/URL — o usuário cola o que copiou.
- **Responsividade**: CSS Grid `72px 260px 1fr 240px`; < 1024 px oculta membros; < 768 px oculta a
  barra lateral.

## R11. Testes

- **Backend**: unitários para gerador de senha (tamanho/alfabeto), `UserProfileFactory`,
  `LoginAttemptPolicy` (com `Clock` fixo), `AuthService`; integração (`@SpringBootTest` +
  Testcontainers + MockMvc) para cada código de resposta de [contracts/auth-api.md](contracts/auth-api.md),
  CSRF ausente → 403, rota protegida sem sessão → 401, migration aplicando/desativando e-mails de
  `example.com` definidos via `@DynamicPropertySource`/variável de teste.
- **Frontend**: validações de cada formulário, mostrar/ocultar senha, carregamento, mapeamento de
  códigos de erro para mensagens, modal (copiar, falha de cópia), navegação entre telas com e-mail
  preenchido, guards, interceptor 401, seleção de canal, renderização das quatro regiões.
- Testes nunca usam e-mails reais; apenas `@example.com`.
