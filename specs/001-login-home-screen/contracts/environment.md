# Contrato: Variáveis de Ambiente

Valores reais ficam em `.env` na raiz (ignorado pelo git). `.env.example` é versionado **apenas
com placeholders**.

| Variável | Usada por | Obrigatória | Exemplo (`.env.example`) | Descrição |
|----------|-----------|-------------|--------------------------|-----------|
| `POSTGRES_DB` | db, backend | sim | `luzichat` | Nome do banco |
| `POSTGRES_USER` | db, backend | sim | `luzichat` | Usuário do banco |
| `POSTGRES_PASSWORD` | db, backend | sim | `change-me` | Senha do banco |
| `LUZICHAT_AUTHORIZED_EMAILS` | backend (migration) | sim | `user1@example.com,user2@example.com` | E-mails autorizados, separados por vírgula. **Nunca versionar os reais.** |
| `LUZICHAT_COOKIE_SECURE` | backend | não (padrão `false`) | `false` | `true` quando servido via HTTPS |
| `LUZICHAT_HTTP_PORT` | frontend (porta publicada) | não (padrão `8082`) | `8082` | Porta do host para acessar o app |
| `LUZICHAT_HTTP_BIND` | frontend (porta publicada) | não (padrão `127.0.0.1`) | `127.0.0.1` | Interface do host; em produção o acesso externo passa pelo proxy reverso com HTTPS |

No backend, o `application.yaml` mapeia `spring.datasource.*` a partir de `POSTGRES_*` e host
`db`. Nos testes, a lista de e-mails é definida pela configuração de teste com endereços
`@example.com`.

Regras:
- Ausência de `LUZICHAT_AUTHORIZED_EMAILS` ou e-mail com formato inválido → backend não inicia,
  com mensagem que **não** ecoa a lista.
- Alterar a lista e reiniciar o backend reaplica a migration repetível.
