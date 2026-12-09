# Luzichat

Chat privado para um grupo pequeno de amigos: canais de texto, salas de voz e compartilhamento
de tela. Só e-mails previamente autorizados conseguem entrar.

> **Sigilo:** a lista de e-mails autorizados nunca entra no repositório (código, specs, testes,
> docs ou commits). Ela vive apenas no arquivo `.env`, que é ignorado pelo git. Testes e exemplos
> usam somente endereços `@example.com`.

## Funcionalidades atuais

- **Primeiro acesso:** o usuário informa um e-mail autorizado e recebe uma senha temporária,
  mostrada uma única vez em um modal com botão de copiar.
- **Criação de senha:** troca da senha temporária por uma senha própria (mínimo 8 caracteres).
- **Login:** e-mail e senha, com bloqueio de 15 minutos após 5 tentativas erradas seguidas.
- **Sessão persistente:** o usuário continua logado depois de recarregar a página, fechar o
  navegador ou reiniciar o backend, até sair pelo menu do usuário.
- **Tela inicial:** layout de 4 regiões (grupos, canais e salas, conversa, membros) com conteúdo
  ilustrativo, que será a base das features de chat, voz e tela.

## Estrutura

```text
backend/    Spring Boot 4 (Java 25), Spring Security, Spring Session JDBC, Flyway, PostgreSQL
frontend/   Angular 21 + Angular Material (tema escuro/verde), servido por Nginx em produção
specs/      Especificações (spec-kit): spec, plano, contratos, tarefas
docker-compose.yml   db + backend + frontend na mesma origem
```

## Rodando com Docker

```bash
cp .env.example .env
# edite .env: POSTGRES_PASSWORD e LUZICHAT_AUTHORIZED_EMAILS (e-mails reais, separados por vírgula)
git check-ignore .env        # deve imprimir ".env"

docker compose up --build -d
docker compose ps            # db, backend e frontend "healthy"
```

Acesse `http://localhost:8082` (ou a porta definida em `LUZICHAT_HTTP_PORT`). Só o frontend
(Nginx) publica porta, e por padrão apenas em `127.0.0.1`: ele serve a SPA e repassa `/api/` ao
backend. O banco e o backend ficam na rede interna do compose.

Produção (VPS com HTTPS em `chat.luuizfernando.tech`): veja [deploy/README.md](deploy/README.md).

Para alterar a lista de e-mails autorizados, edite o `.env` e rode
`docker compose up -d backend`. E-mails removidos da lista são desativados.

## Desenvolvimento local

1. Banco: suba só o `db` do compose publicando a porta, ou use um PostgreSQL local.
2. Backend (`backend/`): defina as variáveis do `.env` no ambiente (com `POSTGRES_HOST=localhost`)
   e rode `./mvnw spring-boot:run`. Veja [backend/README.md](backend/README.md).
3. Frontend (`frontend/`): `npm install` e `npm start`. O `ng serve` usa `proxy.conf.json` para
   mandar `/api` para `http://localhost:8080`. Veja [frontend/README.md](frontend/README.md).

## Testes

```bash
cd backend && ./mvnw verify               # unitários + integração (Testcontainers, requer Docker)
cd frontend && npm test -- --watch=false  # Vitest
cd frontend && npm run build              # build de produção (budgets)
```

## Documentação

- Especificação e plano: [specs/001-login-home-screen/](specs/001-login-home-screen/)
- Contrato da API de autenticação: [auth-api.md](specs/001-login-home-screen/contracts/auth-api.md)
- Variáveis de ambiente: [environment.md](specs/001-login-home-screen/contracts/environment.md)
- Roteiro de validação manual: [quickstart.md](specs/001-login-home-screen/quickstart.md)
