# Deploy na VPS (HTTPS em chat.luuizfernando.tech)

```text
Internet ──443──▶ Nginx do host (TLS, Let's Encrypt)
                     │  chat.luuizfernando.tech → 127.0.0.1:8082
                     ▼
               frontend (Nginx do compose, :8082 só em localhost)
                     │  /api/ → backend:8080 (rede interna)
                     ▼
               backend ──▶ db (rede interna, sem porta publicada)
```

A porta 8080 do host fica livre para a Evolution API. O `backend:8080` acima existe apenas
dentro da rede do Docker e não conflita com ela.

## 1. DNS

No painel do domínio, crie um registro **A** `chat` → IP da VPS. Confira com
`dig +short chat.luuizfernando.tech` antes de emitir o certificado.

## 2. Pré-requisitos na VPS

- Docker com Docker Compose v2
- Nginx e Certbot no host: `sudo apt install nginx certbot python3-certbot-nginx`
- Firewall: liberar somente 22, 80 e 443. **Não** abra a 8082, que fica presa a `127.0.0.1`.

## 3. Aplicação

```bash
git clone <repo> luzichat && cd luzichat
cp .env.example .env
```

Preencha o `.env` (nunca versionado):

| Variável | Valor em produção |
|----------|-------------------|
| `POSTGRES_DB` / `POSTGRES_USER` | ex.: `luzichat` |
| `POSTGRES_PASSWORD` | senha forte (ex.: `openssl rand -base64 32`) |
| `LUZICHAT_AUTHORIZED_EMAILS` | e-mails reais, separados por vírgula |
| `LUZICHAT_COOKIE_SECURE` | `true` (obrigatório com HTTPS) |
| `LUZICHAT_HTTP_PORT` | `8082` (ou vazio, que usa o padrão) |
| `LUZICHAT_HTTP_BIND` | `127.0.0.1` (ou vazio, que usa o padrão) |

```bash
chmod 600 .env
docker compose up --build -d
docker compose ps                         # db, backend e frontend "healthy"
curl -sI http://127.0.0.1:8082/login      # 200
```

## 4. Proxy reverso e certificado

```bash
sudo cp deploy/nginx/nginx.conf /etc/nginx/sites-available/chat.luuizfernando.tech.conf
sudo ln -s /etc/nginx/sites-available/chat.luuizfernando.tech.conf /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

sudo certbot --nginx -d chat.luuizfernando.tech --redirect
```

A config [deploy/nginx/nginx.conf](nginx/nginx.conf) repassa tudo para `127.0.0.1:8082` e
limita o corpo das requisições a 1 MB, que basta para a API de autenticação (aumente quando
houver upload). Ela sempre sobrescreve `X-Forwarded-Proto` com o protocolo real, porque o
backend confia nesse header.

O Certbot adiciona o bloco 443, o redirecionamento HTTP → HTTPS e a renovação automática
(`systemctl list-timers | grep certbot`). A Evolution API pode usar o mesmo Nginx do host com
outro subdomínio (ex.: `api.luuizfernando.tech` → `127.0.0.1:8080`).

## 5. Verificação

```bash
curl -sI https://chat.luuizfernando.tech/login | grep -iE "^HTTP|x-robots"   # 200 + noindex
curl -s -o /dev/null -w "%{http_code}\n" https://chat.luuizfernando.tech/actuator/health  # 404
curl -s -o /dev/null -w "%{http_code}\n" http://chat.luuizfernando.tech/                  # 301
```

No navegador, o cookie `LUZICHAT_SESSION` deve aparecer com `Secure` depois do login (DevTools →
Application → Cookies).

## Atualizar

```bash
git pull && docker compose up --build -d
```

## Backup do banco

```bash
docker compose exec -T db pg_dump -U luzichat luzichat | gzip > luzichat-$(date +%F).sql.gz
```

## Administração

Para liberar um novo primeiro acesso, use o comando SQL em [backend/README.md](../backend/README.md#administração).
