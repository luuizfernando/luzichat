<!--
Sync Impact Report
- Version change: 1.1.0 → 1.2.0 (2026-12-09)
- Princípio modificado: I. Uso Privado e Acesso Restrito — a exceção genérica virou uma lista
  fechada de endpoints públicos (4 endpoints de autenticação + arquivos estáticos do frontend);
  novos endpoints públicos passam a exigir emenda; endpoints de diagnóstico só na rede interna.
- Quality gate 3 alinhado à lista de exceções do Princípio I. Motivo: achado C1 da segunda
  análise da feature 001-login-home-screen (gate contradizia a exceção).
- Templates (.specify/templates/*): não modificados
- TODOs pendentes: nenhum

Histórico anterior
- Version change: 1.0.0 → 1.1.0 (2026-12-09)
- Princípio modificado: I. Uso Privado e Acesso Restrito — explicitada a exceção para os
  endpoints de entrada (login, primeiro acesso, definição de senha, consulta de sessão), sem os
  quais nenhuma autenticação é possível. Motivo: análise da feature 001-login-home-screen
  (achado C1) apontou que a regra absoluta tornava a própria autenticação inviável.
- Version change: (template, sem versão) → 1.0.0
- Princípios definidos (primeira ratificação):
  - [PRINCIPLE_1_NAME] → I. Uso Privado e Acesso Restrito (NON-NEGOTIABLE)
  - [PRINCIPLE_2_NAME] → II. Compartilhamento de Tela em Primeiro Lugar
  - [PRINCIPLE_3_NAME] → III. Monorepo com Frontend e Backend Separados
  - [PRINCIPLE_4_NAME] → IV. Toda Feature Coberta por Testes (NON-NEGOTIABLE)
  - [PRINCIPLE_5_NAME] → V. Toda Feature Documentada em README
- Seções adicionadas: Restrições Técnicas; Fluxo de Desenvolvimento e Quality Gates; Governance
- Seções removidas: nenhuma
- Templates (.specify/templates/*): não modificados — leem a constituição em tempo de execução
- TODOs pendentes: nenhum
-->

# Luzichat Constitution

## Core Principles

### I. Uso Privado e Acesso Restrito (NON-NEGOTIABLE)

O Luzichat é uma aplicação web semelhante ao Discord, de uso exclusivo do proprietário e de
seus amigos. Ela NÃO é um produto público.

- NÃO DEVE existir cadastro aberto: só entra quem for convidado ou estiver numa allowlist
  mantida pelo proprietário.
- Todo endpoint HTTP, conexão WebSocket e canal de sinalização (signaling) DEVE exigir
  autenticação; nenhuma rota de dados ou mídia pode ser acessada anonimamente.
- Exceções: SOMENTE os itens abaixo PODEM ser acessados sem autenticação. Qualquer outro
  endpoint público exige emenda a esta constituição.

  | Endpoint | Finalidade |
  |----------|------------|
  | `GET /api/auth/session` | Informar se há sessão ativa (401 quando não há) e emitir o token CSRF |
  | `POST /api/auth/first-access` | Primeiro acesso: gerar a senha temporária de um e-mail autorizado |
  | `POST /api/auth/password` | Definir a senha a partir da senha temporária |
  | `POST /api/auth/login` | Autenticar com e-mail e senha |
  | Arquivos estáticos do frontend (`index.html`, JS, CSS, fontes, ícones, `robots.txt`) | Carregar a aplicação, sem nenhum dado |

  Esses endpoints NÃO DEVEM retornar dados de domínio (mensagens, salas, membros, mídia) e só
  podem devolver o necessário ao próprio fluxo de autenticação. Endpoints de diagnóstico
  (ex.: health check) NÃO DEVEM ser expostos fora da rede interna da aplicação.
- A aplicação NÃO DEVE ser divulgada, indexada por buscadores (`robots.txt`/`noindex`) nem
  publicada em marketplaces ou listas públicas.
- Segredos (credenciais, chaves, tokens, configuração de TURN) NÃO DEVEM ser commitados no
  repositório; DEVEM vir de variáveis de ambiente ou arquivos fora do controle de versão.

**Rationale**: o público-alvo é um grupo fechado; qualquer exposição pública cria risco de
segurança e de custo de infraestrutura sem benefício algum para o projeto.

### II. Compartilhamento de Tela em Primeiro Lugar

As features centrais são, em ordem de prioridade: (1) compartilhamento de tela e
(2) comunicação por canal de voz.

- Decisões de arquitetura, priorização de backlog e trade-offs de desempenho DEVEM favorecer
  a qualidade e a estabilidade do compartilhamento de tela (latência, resolução, taxa de
  quadros, áudio do sistema quando suportado pelo navegador).
- A transmissão de mídia (tela e voz) DEVE usar tecnologia de tempo real nativa do navegador
  (WebRTC); o backend é responsável por autenticação, salas/canais e sinalização.
- Features secundárias (chat de texto, perfis, emojis, etc.) SÓ DEVEM ser iniciadas quando
  não degradarem as duas features centrais.

**Rationale**: o motivo de existir do Luzichat é assistir/compartilhar telas entre amigos;
todo o resto é acessório.

### III. Monorepo com Frontend e Backend Separados

O repositório `luzichat` é um monorepo que agrupa os dois projetos, cada um em seu diretório,
sem repositórios Git separados.

- `frontend/`: aplicação Angular.
- `backend/`: aplicação Spring Boot.
- Cada projeto DEVE ser compilável, testável e executável de forma independente, com seu
  próprio gerenciador de build (npm/Angular CLI no frontend; Maven ou Gradle no backend).
- A comunicação entre eles DEVE ocorrer apenas por contratos explícitos (API REST e mensagens
  WebSocket/sinalização documentadas); o frontend NÃO DEVE depender de detalhes internos do
  backend e vice-versa.

**Rationale**: um único repositório simplifica versionamento e mudanças coordenadas, enquanto
a separação por diretório mantém cada stack isolada e substituível.

### IV. Toda Feature Coberta por Testes (NON-NEGOTIABLE)

- Nenhuma feature é considerada concluída sem testes automatizados que cubram seu
  comportamento principal e seus casos de erro relevantes.
- Backend: testes unitários de serviços e testes de integração de controllers/endpoints e da
  sinalização (JUnit + Spring Boot Test).
- Frontend: testes unitários de componentes e serviços Angular; fluxos críticos (entrar em
  canal de voz, iniciar/parar compartilhamento de tela) DEVEM ter testes que validem a lógica
  de estado, usando mocks das APIs de mídia do navegador quando necessário.
- Testes NUNCA DEVEM ser alterados apenas para fazer a suíte passar; uma falha DEVE ser
  investigada e corrigida no código sob teste. Um teste só pode mudar quando o requisito
  mudou, com aprovação explícita do proprietário.
- A suíte de testes de ambos os projetos DEVE passar antes de qualquer merge na branch
  principal.

**Rationale**: com poucos mantenedores e funcionalidades de tempo real difíceis de testar
manualmente, testes automatizados são a única garantia confiável contra regressões.

### V. Toda Feature Documentada em README

- Toda feature DEVE ser documentada em README no mesmo conjunto de mudanças que a implementa.
- O `README.md` da raiz DEVE descrever o propósito do projeto, a estrutura do monorepo, como
  rodar frontend e backend juntos e a lista de features existentes.
- `frontend/README.md` e `backend/README.md` DEVEM descrever setup, variáveis de ambiente,
  comandos de build/teste e o funcionamento de cada feature naquela camada.
- Mudanças de comportamento ou de configuração DEVEM atualizar o README correspondente.

**Rationale**: documentação junto ao código permite que qualquer amigo do grupo (ou o próprio
proprietário, meses depois) consiga rodar, entender e manter o projeto.

## Restrições Técnicas

- **Plataforma**: aplicação exclusivamente web, executada em navegadores modernos com suporte
  a WebRTC e `getDisplayMedia`. Apps desktop/mobile nativos estão fora do escopo.
- **Frontend**: Angular com TypeScript em modo estrito. O uso de `any` é proibido; tipos
  desconhecidos DEVEM usar `unknown` com narrowing antes do uso.
- **Backend**: Spring Boot (Java), expondo API REST e WebSocket para sinalização.
- **Escala**: o sistema é dimensionado para um pequeno grupo de amigos. Soluções DEVEM seguir
  YAGNI: infraestrutura distribuída, multi-tenant ou de alta escala NÃO DEVE ser introduzida
  sem necessidade demonstrada.
- **Implantação**: qualquer ambiente acessível pela internet DEVE estar protegido por
  autenticação (Princípio I) e servir tráfego apenas via HTTPS/WSS.

## Fluxo de Desenvolvimento e Quality Gates

- Features seguem o fluxo Spec Kit: especificação → plano → tarefas → implementação.
- Todo plano de implementação DEVE incluir uma verificação de conformidade com esta
  constituição (Constitution Check), justificando explicitamente qualquer desvio.
- Uma feature só é considerada pronta quando:
  1. os testes do frontend e do backend afetados passam (Princípio IV);
  2. o(s) README(s) correspondentes foram atualizados (Princípio V);
  3. nenhum endpoint ou canal novo ficou acessível sem autenticação, exceto os listados nas
     exceções do Princípio I.

## Governance

- Esta constituição prevalece sobre quaisquer outras práticas ou convenções do projeto.
- Emendas DEVEM ser feitas editando este arquivo, registrando o motivo da mudança e
  atualizando versão e data de emenda.
- Versionamento semântico da constituição:
  - MAJOR: remoção ou redefinição incompatível de princípios ou regras de governança;
  - MINOR: novo princípio/seção ou expansão material de orientação;
  - PATCH: esclarecimentos, redação e correções sem efeito semântico.
- Revisões de especificações, planos e código DEVEM verificar conformidade com os princípios
  acima; complexidade adicional DEVE ser justificada por escrito no plano da feature.

**Version**: 1.2.0 | **Ratified**: 2026-11-30 | **Last Amended**: 2026-12-09
