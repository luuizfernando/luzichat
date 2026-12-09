# Contrato de UI: Rotas e Navegação

| Rota | Componente | Guard | Comportamento |
|------|-----------|-------|---------------|
| `/login` | `LoginPage` | `guestGuard` | Com sessão → `/` |
| `/primeiro-acesso` | `FirstAccessPage` | `guestGuard` | Com sessão → `/` |
| `/alterar-senha` | `ChangePasswordPage` | `guestGuard` | Sem e-mail no estado de navegação → `/primeiro-acesso` |
| `/` | `HomePage` | `authGuard` | Sem sessão → `/login` |
| `**` | — | — | → `/` |

## Transições

| Evento | De | Para | Detalhe |
|--------|----|------|---------|
| Link "Primeiro acesso" | `/login` | `/primeiro-acesso` | — |
| E-mail autorizado e não confirmado | `/primeiro-acesso` | modal → `/alterar-senha` | modal não fecha por clique fora/Esc; botão "Já copiei, continuar"; e-mail via `state` |
| Senha alterada | `/alterar-senha` | `/login` | e-mail preenchido via `state`; snackbar "Senha criada. Entre com sua nova senha." |
| Login ok | `/login` | `/` | `replaceUrl: true` |
| "Sair" (menu do usuário) | `/` | `/login` | `POST /logout`; `replaceUrl: true` |
| Qualquer 401 de API | qualquer | `/login` | interceptor limpa a sessão |
| "Esqueceu a senha?" | `/login` | `/login` | snackbar: "Peça ao administrador para liberar um novo primeiro acesso." |

## Textos fixos

**Login**: rótulos "E-mail" (placeholder "voce@email.com") e "Senha"; erros "Informe seu e-mail",
"E-mail inválido", "Informe sua senha"; botão "Entrar"; links "Esqueceu a senha?" e
"Primeiro acesso"; aria do olho "Mostrar senha"/"Ocultar senha".

**Primeiro acesso**: sem título; texto "Informe o e-mail autorizado para gerar sua
senha temporária."; campo "E-mail"; botão "Confirmar e-mail"; link "Voltar ao login".

**Modal da senha temporária**: título "Sua senha temporária"; senha em fonte monoespaçada e
selecionável; aviso "Copie esta senha: ela é necessária para criar sua senha e não será exibida
novamente."; botões "Copiar senha" (sucesso: "Senha copiada"; falha: "Não foi possível copiar.
Selecione e copie manualmente.") e "Já copiei, continuar".

**Alterar senha**: título "Crie sua senha"; e-mail exibido somente leitura; campos "Senha
temporária", "Nova senha", "Confirmar nova senha" (todos com mostrar/ocultar); erros "Informe a
senha temporária", "A senha deve ter pelo menos 8 caracteres", "As senhas não coincidem"; botão
"Salvar senha".

Mensagens de erro de API: ver [auth-api.md](auth-api.md#mapeamento-para-mensagens-da-ui).
