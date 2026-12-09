# Quickstart: validar Login, Primeiro Acesso e Tela Inicial

## Pré-requisitos

- Docker com Docker Compose v2
- Para testes fora do Docker: JDK 25, Node.js compatível com Angular 21 (`cd frontend && npm install`)

## Configuração

```bash
cp .env.example .env
# edite .env: defina POSTGRES_PASSWORD e LUZICHAT_AUTHORIZED_EMAILS com os e-mails reais
git check-ignore .env   # deve imprimir ".env"
```

Variáveis: [contracts/environment.md](contracts/environment.md).

## Subir tudo

```bash
docker compose up --build -d
docker compose ps        # db, backend e frontend "healthy"/"running"
```

App em `http://localhost:8082` (ou `LUZICHAT_HTTP_PORT`).

## Testes automatizados

```bash
cd backend && ./mvnw verify          # requer Docker (Testcontainers)
cd frontend && npm test -- --watch=false
cd frontend && npm run build         # sem erro de budget
```

## Validação manual

Use um e-mail da sua allowlist (aqui chamado `<autorizado>`) e um fora dela.

| # | Passo | Resultado esperado |
|---|-------|--------------------|
| 1 | Abrir `/` sem sessão | Vai para `/login`, igual a [assets/login-reference.png](assets/login-reference.png), com link "Primeiro acesso" |
| 2 | Primeiro acesso com e-mail fora da lista | "Este e-mail não tem acesso ao Luzichat." |
| 3 | Primeiro acesso com `<autorizado>` | Modal com senha temporária, aviso e "Copiar senha"; não fecha com Esc/clique fora |
| 4 | "Copiar senha" → "Já copiei, continuar" | Snackbar "Senha copiada"; vai para "Crie sua senha" com o e-mail exibido |
| 5 | Repetir primeiro acesso com `<autorizado>` | "Este e-mail já foi confirmado..." e nenhuma senha |
| 6 | Tentar entrar no login com a senha temporária | "E-mail ou senha inválidos" |
| 7 | Alterar senha: temporária errada | "Senha temporária inválida" |
| 8 | Alterar senha: nova < 8 ou confirmação diferente | Erros nos campos; nada enviado |
| 9 | Alterar senha corretamente | Login com e-mail preenchido e snackbar de sucesso |
| 10 | Entrar com e-mail + nova senha | Tela inicial nas 4 regiões ([assets/home-reference.png](assets/home-reference.png)); rodapé com nome/@/iniciais do usuário |
| 11 | Clicar em `#links-e-memes`; usar controles de voz/tela/enviar | Canal selecionado; controles não quebram nem pedem permissão de mídia |
| 12 | Recarregar; depois `docker compose restart backend` e recarregar | Continua logado nas duas vezes |
| 13 | Errar a senha 5 vezes | 5ª/6ª tentativa: "Muitas tentativas..." |
| 14 | Menu do usuário → "Sair"; botão voltar | Login; voltar não mostra a tela inicial |
| 15 | Reset pelo admin (comando no `backend/README.md`) e repetir passo 3 | Nova senha temporária exibida |
| 16 | `curl -i http://localhost:8082/robots.txt` e página inicial | `Disallow: /`; header `X-Robots-Tag: noindex, nofollow` |
| 17 | `git grep -i "<parte do e-mail real>"` | Nenhum resultado |
