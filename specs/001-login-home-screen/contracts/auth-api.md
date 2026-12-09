# Contrato: API de Autenticação

Base: `/api/auth` (mesma origem do frontend, via Nginx). JSON UTF-8.
Requisições mutáveis exigem o header `X-XSRF-TOKEN` com o valor do cookie `XSRF-TOKEN`
(ausente/errado → `403`). Erros seguem `{ "code": ApiErrorCode, "message": string }`.

Sessão: cookie `LUZICHAT_SESSION` (`HttpOnly`, `SameSite=Lax`, `Secure` configurável).

## GET /api/auth/session — público

Retorna o usuário da sessão atual. Também garante a emissão do cookie `XSRF-TOKEN`.

| Status | Corpo |
|--------|-------|
| 200 | `AuthUser` |
| 401 | `{ code: "UNAUTHENTICATED" }` |

`AuthUser`: `{ "id": 1, "email": "user1@example.com", "displayName": "User1", "handle": "@user1", "initials": "US" }`

## POST /api/auth/first-access — público

Request: `{ "email": "user1@example.com" }`

| Status | Corpo | Quando |
|--------|-------|--------|
| 200 | `{ "email": "user1@example.com", "temporaryPassword": "Xk7pQ2mZr9Tb" }` | autorizado, ativo, não confirmado → gera senha e marca confirmado |
| 400 | `VALIDATION_ERROR` | e-mail vazio ou inválido |
| 404 | `NOT_AUTHORIZED` | e-mail fora da allowlist ou inativo |
| 409 | `ALREADY_CONFIRMED` | e-mail já confirmado |

Header obrigatório na resposta 200: `Cache-Control: no-store`.

## POST /api/auth/password — público

Request: `{ "email": "...", "temporaryPassword": "...", "newPassword": "..." }`

| Status | Corpo | Quando |
|--------|-------|--------|
| 204 | — | senha temporária confere → grava nova senha, invalida a temporária |
| 400 | `VALIDATION_ERROR` | campos vazios; `newPassword` < 8 ou > 128 caracteres |
| 400 | `INVALID_TEMPORARY_PASSWORD` | e-mail sem temporária válida ou senha temporária errada (conta como falha) |
| 423 | `ACCOUNT_LOCKED` | bloqueado por tentativas |

A confirmação da nova senha é validada só no frontend.

## POST /api/auth/login — público

Request: `{ "email": "...", "password": "..." }`

| Status | Corpo | Quando |
|--------|-------|--------|
| 200 | `AuthUser` + `Set-Cookie` de sessão nova | credenciais corretas |
| 400 | `VALIDATION_ERROR` | campos vazios / e-mail inválido |
| 401 | `INVALID_CREDENTIALS` | e-mail inexistente/inativo, sem senha definida, senha errada, ou senha temporária usada como senha |
| 423 | `ACCOUNT_LOCKED` | 5 falhas em 15 min; vale até `locked_until`. Só e-mails da lista acumulam falhas (risco aceito na spec) |

## POST /api/auth/logout — autenticado

| Status | Corpo |
|--------|-------|
| 204 | sessão invalidada, cookie removido |
| 401 | sem sessão |

## Demais rotas

Qualquer outra rota sob `/api/**` exige sessão (401 sem ela). `/actuator/health` só é acessível
dentro da rede do compose (não publicado pelo Nginx).

## Mapeamento para mensagens da UI

| code | Mensagem |
|------|----------|
| INVALID_CREDENTIALS | "E-mail ou senha inválidos" |
| ACCOUNT_LOCKED | "Muitas tentativas. Tente novamente em alguns minutos." |
| NOT_AUTHORIZED | "Este e-mail não tem acesso ao Luzichat." |
| ALREADY_CONFIRMED | "Este e-mail já foi confirmado. Fale com o administrador para liberar um novo acesso." |
| INVALID_TEMPORARY_PASSWORD | "Senha temporária inválida" |
| erro de rede / 5xx | "Não foi possível concluir agora. Tente novamente." |
