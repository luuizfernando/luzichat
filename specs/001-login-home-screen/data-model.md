# Data Model: Tela de Login e Tela Inicial Pós-Login

## Banco de dados (PostgreSQL)

### `authorized_user` (V1__create_authorized_user.sql)

| Coluna | Tipo | Regras |
|--------|------|--------|
| id | `bigint` identity | PK |
| email | `varchar(254)` | NOT NULL, UNIQUE, sempre minúsculo e sem espaços (CHECK `email = lower(trim(email))`) |
| display_name | `varchar(100)` | NOT NULL; derivado do e-mail na primeira inserção |
| handle | `varchar(64)` | NOT NULL, UNIQUE; `@` + parte local (sem regra de desempate: a spec assume que não há colisão) |
| password_hash | `varchar(255)` | NULL até concluir o primeiro acesso |
| temporary_password_hash | `varchar(255)` | NULL quando não há senha temporária válida |
| temporary_password_created_at | `timestamptz` | NULL junto com o hash |
| email_confirmed | `boolean` | NOT NULL DEFAULT false |
| active | `boolean` | NOT NULL DEFAULT true; false quando o e-mail sai da allowlist |
| failed_login_attempts | `int` | NOT NULL DEFAULT 0 |
| locked_until | `timestamptz` | NULL |
| created_at / updated_at | `timestamptz` | NOT NULL |

A entidade "Senha temporária" da spec é representada pelas colunas `temporary_password_*`: só
existe uma por usuário, e gerar outra sobrescreve (invalida) a anterior.

### Sessões (V2__create_spring_session.sql)

Tabelas padrão `SPRING_SESSION` e `SPRING_SESSION_ATTRIBUTES` do Spring Session JDBC (script
oficial para PostgreSQL). O atributo principal é o `SecurityContext` com o id do usuário.

### Migration repetível `AuthorizedUsersMigration`

Entrada: `LUZICHAT_AUTHORIZED_EMAILS`. Efeito: upsert de cada e-mail (`active = true`, perfil
derivado se a linha é nova) e `active = false` para os que não estão na lista. Nunca altera
senha, confirmação ou bloqueio.

## Estados do usuário

```text
                        first-access (gera temporária)
 [autorizado, não confirmado] ───────────────────────────▶ [confirmado, aguardando troca]
          ▲                                                        │ password (temporária ok)
          │ admin: email_confirmed = false                          ▼
          └──────────────────────────────────────────────── [ativo com senha]
                                                                    │ login ok / falhas
                                                                    ▼
                                         5 falhas em 15 min → [bloqueado até locked_until]
 qualquer estado ── e-mail removido do .env ──▶ active = false (login e first-access negados)
```

Regras:
- `first-access` só gera senha se `active && !email_confirmed`.
- `password` só aceita se `temporary_password_hash` confere; sucesso grava `password_hash`, zera
  `temporary_password_*`, zera falhas.
- `login` só aceita `active && password_hash != null && !bloqueado`; senha temporária nunca vale
  para login.
- Reset pelo administrador: `email_confirmed = false` (opcionalmente `password_hash = null`);
  documentado no `backend/README.md`.

## Frontend

### AuthUser (`core/auth/auth.models.ts`)
`id: number`, `email: string`, `displayName: string`, `handle: string`, `initials: string` —
espelha a resposta de `/api/auth/session` e `/api/auth/login`.

### ApiError
`{ code: ApiErrorCode; message: string }`, com
`ApiErrorCode = 'INVALID_CREDENTIALS' | 'ACCOUNT_LOCKED' | 'NOT_AUTHORIZED' | 'ALREADY_CONFIRMED' | 'INVALID_TEMPORARY_PASSWORD' | 'VALIDATION_ERROR'` (derivado de um array `as const`).

### Estados de formulário
`idle → submitting → success | error(code)` para login, primeiro acesso e troca de senha.

### Tela inicial (`features/home/data/workspace.models.ts`)

```text
Workspace 1─* VoiceRoom *─* Member
Workspace 1─* TextChannel 1─* Message *─1 Member
Workspace 1─* Member
```

- **Workspace**: `id`, `name`, `initials`, `onlineCount`, `memberCount`, `voiceRooms`, `textChannels`, `members`; a coluna de servidores lista `WorkspaceSummary` (`id`, `initials`).
- **Member**: `id`, `name`, `initials`, `color: AvatarColor`, `status: 'online' | 'offline'`, `activity`.
- **VoiceRoom**: `id`, `name`, `state: 'live' | 'empty' | 'scheduled'`, `durationLabel`, `participantIds`, `screenShare?: { presenterId }`.
- **TextChannel**: `id`, `name`, `topic`, `unreadCount`, `messages`.
- **Message**: `id`, `authorId`, `sentAt` (ISO), `text`, `kind: 'text' | 'system'`.

Conteúdo ilustrativo fixo em `mock-workspace.ts`; o rodapé usa o `AuthUser` do `SessionStore`.
`selectedChannelId` inicial = `'geral'`.
