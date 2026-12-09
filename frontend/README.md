# Luzichat — Frontend

Angular 21 (standalone, signals, zoneless, OnPush) com Angular Material como design system,
em tema escuro com a cor primária verde `#5BE3A0`.

## Telas e rotas

| Rota | Tela | Acesso |
|------|------|--------|
| `/login` | Login: e-mail, senha com mostrar/ocultar, "Esqueceu a senha?", "Primeiro acesso" | só sem sessão |
| `/primeiro-acesso` | Informa o e-mail autorizado; um modal mostra a senha temporária com "Copiar senha" | só sem sessão |
| `/alterar-senha` | Senha temporária, nova senha e confirmação | só sem sessão (vindo do primeiro acesso) |
| `/` | Tela inicial: grupos, canais e salas de voz, conversa, membros | só com sessão |
| `**` | Redireciona para `/` | — |

Contrato completo: [routes.md](../specs/001-login-home-screen/contracts/routes.md).

## Organização

```text
src/app/core/auth/      AuthApi, SessionStore, guards, interceptor de 401, modelos
src/app/features/       login, first-access, change-password, home (com data/ e WorkspaceStore)
src/app/shared/         logo, auth-card, avatar
src/styles.scss         tema Material (M3, escuro) e variáveis --lz-*
```

- A sessão é carregada antes da primeira navegação (`provideAppInitializer`). O `SessionStore`
  guarda só o usuário. A sessão real vive no cookie HttpOnly do backend, e `load()` nunca
  rejeita: sem sessão, o usuário fica `null`.
- `authGuard` manda quem não tem sessão para `/login`. `guestGuard` manda quem tem sessão para
  `/` (vale para login, primeiro acesso e alteração de senha).
- Um 401 de qualquer API protegida limpa a sessão local e volta ao login. A exceção são
  `/api/auth/session` e `/api/auth/login`, onde o 401 faz parte do fluxo normal.
- O e-mail passa de uma tela para a outra pelo `state` da navegação
  (`router.navigate(..., { state: { email } })`). Depois de recarregar a página, ele é lido do
  `history.state`.
- O modal da senha temporária não fecha por Esc nem por clique fora: só pelo botão
  "Já copiei, continuar".
- "Sair" leva ao login mesmo que o `POST /logout` falhe (por exemplo, se a sessão já tinha
  acabado).
- O CSRF usa o cookie `XSRF-TOKEN` e o header `X-XSRF-TOKEN` (`withXsrfConfiguration`).
- O conteúdo da tela inicial é ilustrativo (`features/home/data/mock-workspace.ts`), e os
  modelos já estão prontos para receber dados reais. O `WorkspaceStore` é fornecido pelo
  `HomePage`, com uma instância por visita. Assim o conteúdo ilustrativo fica no chunk lazy da
  rota, e não no bundle inicial.
- Na tela inicial, só a troca de canal funciona: ela não altera a URL. Os demais controles
  (voz, câmera, tela, envio de mensagem, busca) são inertes até as próximas features.
- O `app-avatar` é decorativo por padrão. Com `label`, vira uma imagem acessível
  (`role="img"`), e o status entra no nome acessível, por exemplo "Luiz (online)".

## Desenvolvimento

```bash
npm install
npm start        # ng serve em http://localhost:4200, com /api → http://localhost:8080 (proxy.conf.json)
```

O backend precisa estar rodando na porta 8080 (veja [../backend/README.md](../backend/README.md)).

## Testes e build

```bash
npm test -- --watch=false   # Vitest
npm run build               # saída em dist/frontend/browser (budget: 4 kB de estilo por componente)
```

## Produção

`Dockerfile` (multi-stage `node:24-alpine` → `nginx:alpine`) e `nginx.conf`:

- fallback da SPA para `index.html`;
- `/api/` repassado para `http://backend:8080`. Ele repassa o `X-Forwarded-Proto` recebido do
  proxy do host, ou usa o próprio protocolo quando não há proxy, para o backend saber se a
  requisição original era HTTPS;
- header `X-Robots-Tag: noindex, nofollow` em todas as respostas, junto com `robots.txt`. Os
  headers se repetem em cada `location`, porque o Nginx não herda `add_header` quando a
  `location` define os seus;
- arquivos estáticos (com hash no nome) em cache por 1 ano, e `index.html` sem cache;
- `/actuator` bloqueado.
