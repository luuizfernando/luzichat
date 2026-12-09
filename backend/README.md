# Luzichat — Backend

Spring Boot 4.2 (Java 25) com Spring Security 7, Spring Session JDBC, Flyway e PostgreSQL 18.
Expõe a API de autenticação em `/api/auth/*`. Em produção fica atrás do Nginx do frontend,
na mesma origem e sem porta publicada.

## Requisitos

- JDK 25 (`JAVA_HOME` apontando para ele; o `./mvnw` usa o `JAVA_HOME`)
- Docker, para os testes de integração (Testcontainers) e para o banco local

## Variáveis de ambiente

Contrato completo: [environment.md](../specs/001-login-home-screen/contracts/environment.md).

| Variável | Padrão | Uso |
|----------|--------|-----|
| `POSTGRES_HOST` / `POSTGRES_PORT` | `db` / `5432` | Endereço do banco (`localhost` fora do Docker) |
| `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD` | `luzichat` / `luzichat` / — | Credenciais do banco |
| `LUZICHAT_AUTHORIZED_EMAILS` | — (obrigatória) | E-mails autorizados, separados por vírgula. **Só no `.env`.** |
| `LUZICHAT_COOKIE_SECURE` | `false` | `true` quando servido via HTTPS |

Sem `LUZICHAT_AUTHORIZED_EMAILS`, ou com algum e-mail inválido, o backend não inicia. A
mensagem de erro não mostra a lista.

## Rodando

```bash
# com o banco acessível em localhost:5432
export POSTGRES_HOST=localhost POSTGRES_PASSWORD=... LUZICHAT_AUTHORIZED_EMAILS=...
./mvnw spring-boot:run
```

## Migrations (Flyway)

| Migration | Conteúdo |
|-----------|----------|
| `V1__create_authorized_user.sql` | Tabela `authorized_user` (e-mail, hashes, confirmação, bloqueio) |
| `V2__create_spring_session.sql` | Tabelas do Spring Session JDBC |
| `AuthorizedUsersMigration` (Java, repetível) | Sincroniza `authorized_user` com `LUZICHAT_AUTHORIZED_EMAILS`: insere os novos, reativa os que voltaram e desativa os removidos. Roda de novo sempre que a lista muda. |

Sobre a `AuthorizedUsersMigration`:

- Os e-mails nunca aparecem em SQL versionado. A lista vem só da variável de ambiente.
- O checksum é o hash da lista normalizada (minúsculas, sem espaços, sem duplicados). Por isso
  a migration é reaplicada quando a lista muda. O histórico do Flyway guarda só a descrição e o
  checksum, nunca os e-mails.
- Para usuários que já existem, nunca altera senha, confirmação, bloqueio, nome ou @. E-mails
  removidos da lista ficam inativos, sem perder dados.
- As mensagens de erro de validação da lista não repetem nenhum e-mail.

Não edite `V1`/`V2` depois de aplicadas: o Flyway valida o checksum de cada migration
versionada. Isso inclui comentários: mudar até um comentário faz o backend parar de subir
em bancos já migrados. Mudanças de schema vão em uma nova `V3__...`.

### Perfil derivado do e-mail

Nome de exibição, @ e iniciais vêm da parte local do e-mail (antes do `@`), quebrada em
`.`, `_`, `-`, `+` e espaços. Por exemplo, `joao.silva@...` vira "Joao Silva", `@joao.silva` e
"JS". Nome e @ são truncados para caber nas colunas (100 e 64 caracteres).

## Endpoints

Contrato: [auth-api.md](../specs/001-login-home-screen/contracts/auth-api.md). São públicos apenas
os quatro primeiros (Constituição, Princípio I). Requisições que alteram estado exigem o header
CSRF `X-XSRF-TOKEN` com o valor do cookie `XSRF-TOKEN`.

| Método e rota | Resposta |
|---------------|----------|
| `GET /api/auth/session` | 200 com o usuário, ou 401. Também emite o cookie CSRF. |
| `POST /api/auth/first-access` | 200 com a senha temporária (exibida uma única vez), ou 404/409 |
| `POST /api/auth/password` | 204: troca a senha temporária pela definitiva |
| `POST /api/auth/login` | 200 com o usuário e o cookie `LUZICHAT_SESSION`; 401 ou 423 (bloqueio) |
| `POST /api/auth/logout` | 204: encerra a sessão e expira o cookie (exige sessão) |

`/actuator/health` existe apenas para o healthcheck interno do compose: o Nginx não o expõe.
As respostas de erro são JSON no formato `{ "code": ..., "message": ... }`. O 401 também sai
em JSON, sem redirecionamento, como a SPA espera.

## Regras de autenticação

- **Senha temporária**: 12 caracteres aleatórios, sem caracteres ambíguos (`0 O 1 l I`). É
  devolvida uma única vez, com `Cache-Control: no-store`. A busca do usuário usa lock
  pessimista (`SELECT ... FOR UPDATE`), para que duas requisições simultâneas não gerem duas
  senhas.
- **Hash de senha**: Argon2id (`{argon2@SpringSecurity_v5_8}`, via BouncyCastle). O BCrypt não
  serve porque rejeita senhas com mais de 72 bytes, e a nova senha pode ter até 128 caracteres.
  Hashes `{bcrypt}` antigos continuam válidos no login.
- **Login**: só aceita usuários ativos com senha definitiva. A senha temporária nunca vale no
  login. A mensagem de erro é sempre genérica.
- **Bloqueio**: 5 falhas seguidas bloqueiam o e-mail por 15 minutos. Isso vale para o login e
  para a troca de senha, mas só conta para e-mails da lista. O fim do bloqueio é gravado com a
  precisão do `timestamptz` (microssegundos). Sem isso, o arredondamento do PostgreSQL podia
  estender o bloqueio.
- **Sessão**: o login troca o ID da sessão, contra fixação de sessão. `GET /api/auth/session`
  sempre grava o cookie `XSRF-TOKEN`, de onde a SPA tira o token CSRF.

## Sessão e cookies

- A sessão não expira por inatividade (`spring.session.timeout: -1s`). O Spring Session grava
  `MAX_INACTIVE_INTERVAL = -1` e `EXPIRY_TIME = Long.MAX_VALUE`, então a limpeza periódica não
  a remove. Como fica no PostgreSQL, sobrevive a reinícios. Expiração de sessão fica como
  trabalho futuro.
- A consulta padrão de exclusão do Spring Session JDBC só remove sessões com
  `MAX_INACTIVE_INTERVAL >= 0`. Com ela, o logout nunca apagaria as nossas sessões. O
  `SessionConfig` troca essa consulta por uma exclusão só pelo ID.
- O logout invalida a sessão: apaga a linha em `SPRING_SESSION`, e o Spring Session expira o
  cookie.
- O cookie `LUZICHAT_SESSION` é configurado no `SessionConfig`, e não em
  `server.servlet.session.cookie.*`, porque o Boot 4 não aplica essas propriedades em todos os
  contextos (por exemplo, nos testes com MockMvc). Ele é `HttpOnly`, `SameSite=Lax`, `Secure`
  conforme `LUZICHAT_COOKIE_SECURE`, com max-age de 400 dias, o limite dos navegadores.

## Atrás de proxy reverso

`server.request.header.forwarded.strategy: web-server` ativa o `RemoteIpValve` do Tomcat. Ele
aceita `X-Forwarded-For`/`X-Forwarded-Proto` somente de IPs internos (a rede do compose).
Assim, uma requisição que chegou via HTTPS no proxy do host é tratada como segura, e o cookie
CSRF também sai `Secure`.

## Build

O `spring-boot-configuration-processor` gera os metadados das propriedades `luzichat.*`
(autocomplete e validação na IDE), a partir de
`src/main/resources/META-INF/additional-spring-configuration-metadata.json`. Ele fica declarado
em `annotationProcessorPaths` porque o JDK 23+ não roda annotation processors implicitamente.
O `maven-failsafe-plugin` executa os testes `*IT` em `./mvnw verify`.

## Administração

Liberar um novo primeiro acesso, para quem perdeu a senha temporária ou esqueceu a senha:

```sql
UPDATE authorized_user SET email_confirmed = false WHERE email = '<email>';
```

Com o compose (troque `luzichat` pelos valores de `POSTGRES_USER`/`POSTGRES_DB` do seu `.env`):

```bash
docker compose exec db psql -U luzichat -d luzichat \
  -c "UPDATE authorized_user SET email_confirmed = false WHERE email = '<email>';"
```

Depois disso o usuário refaz o primeiro acesso e recebe uma nova senha temporária.

## Testes

```bash
./mvnw verify   # unitários (surefire, *Test) + integração (failsafe, *IT, Testcontainers)
```

Política de testes: cada teste faz uma única asserção e não depende de outro (cenários com
vários fatos ficam em classes `@Nested`, com o arrange no `@BeforeEach`). As regras completas
(F.I.R.S.T., limites, bugs) estão no [CLAUDE.md](CLAUDE.md).

Os testes usam apenas `user1@example.com` e `user2@example.com`. Eles vêm de
`src/test/resources/config/application.yaml`, que é carregado junto com a configuração
principal e tem precedência sobre ela (`classpath:/config/` vence `classpath:/`).
`IntegrationTest` é a base dos testes de integração:
- PostgreSQL via Testcontainers;
- MockMvc com os filtros reais (Spring Security e Spring Session);
- relógio controlável (`MutableClock`);
- helpers para CSRF, login e definição direta de senha.
