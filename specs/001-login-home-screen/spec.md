# Feature Specification: Tela de Login e Tela Inicial Pós-Login

**Feature Branch**: `001-login-home-screen`

**Created**: 2026-12-08

**Status**: Draft

**Input**: User description: "Desenvolva duas páginas da luzichat: A página de login e uma tela genérica que o usuário verá após logar, que futuramente será a tela de chat. A tela de login está anexada no chat, é a primeira imagem. A tela genérica, que não está tão genérica, deve ter a inspiração da segunda imagem. O usuário ao digitar as informações acessa a tela genérica."

**Referências visuais**:

- Tela de login: [assets/login-reference.png](assets/login-reference.png)
- Tela inicial pós-login (inspiração): [assets/home-reference.png](assets/home-reference.png)

## Clarifications

### Session 2026-12-08

- Q: A autenticação real entra nesta feature? → A: Sim, desde o primeiro momento. Os e-mails autorizados são cadastrados por uma migration do backend; a lista de e-mails é sigilosa e não pode aparecer em commits nem em documentos de especificação. A feature inclui um docker-compose que sobe a aplicação e o banco de dados.
- Q: Como um e-mail autorizado obtém sua senha, se a migration cadastra apenas e-mails? → A: Fluxo de primeiro acesso: tela para digitar o e-mail → se autorizado, recebe uma senha temporária → tela de alteração de senha → volta à tela de login e entra com e-mail + nova senha.
- Q: Por qual canal a senha temporária é entregue? → A: Não há envio por e-mail. A senha temporária aparece num modal na própria tela, com botão de copiar e aviso de que ela precisa ser copiada para acessar. Ao confirmar o e-mail, o sistema marca o e-mail como confirmado; com a marca ativa, a senha temporária não é exibida de novo. Quem não copiou fala com o administrador, que desmarca a confirmação manualmente para o processo poder ser repetido.
- Q: Quais partes do projeto o docker-compose deve subir? → A: Três serviços: banco PostgreSQL, backend e frontend compilado servido por um servidor web que também encaminha as chamadas de API ao backend, tudo num único endereço.

## User Scenarios & Testing *(mandatory)*

### User Story 0 - Primeiro acesso: obter senha temporária e definir a senha (Priority: P1)

Um amigo autorizado que ainda não tem senha abre o Luzichat e, a partir da tela de login, vai à
tela "Primeiro acesso", onde informa apenas o e-mail. Se o e-mail estiver na lista de autorizados
e ainda não tiver sido confirmado, um modal mostra a senha temporária, com botão de copiar e o aviso
de que ela deve ser copiada para acessar. Ao fechar o modal, ele vai para a tela de alteração de
senha, que tem três campos: senha temporária, nova senha e confirmação da nova senha. Depois de
salvar, ele volta à tela de login e entra com e-mail + nova senha.

**Why this priority**: sem esse fluxo nenhum usuário autorizado consegue ter uma senha, e o login
(User Story 1) fica inutilizável.

**Independent Test**: com um e-mail autorizado ainda não confirmado, pedir a senha temporária,
copiá-la, definir a nova senha e confirmar que o login seguinte funciona só com a nova senha.

**Acceptance Scenarios**:

1. **Given** um e-mail autorizado e não confirmado, **When** ele é informado na tela de primeiro
   acesso, **Then** o sistema gera uma senha temporária, marca o e-mail como confirmado e exibe um
   modal com a senha, um botão "Copiar senha" e o aviso "Copie esta senha: ela é necessária para
   criar sua senha e não será exibida novamente."
2. **Given** o modal da senha temporária aberto, **When** o usuário aciona "Copiar senha",
   **Then** a senha vai para a área de transferência e o modal confirma a cópia.
3. **Given** o modal da senha temporária aberto, **When** o usuário aciona "Já copiei,
   continuar" (único jeito de fechar o modal), **Then** o usuário está na tela de
   alteração de senha com o e-mail já identificado e os campos "Senha temporária", "Nova senha" e
   "Confirmar nova senha".
4. **Given** a tela de alteração de senha, **When** o usuário informa a senha temporária correta e
   uma nova senha válida igual à confirmação, **Then** a nova senha é salva, a senha temporária
   deixa de valer e ele é levado à tela de login com o e-mail já preenchido.
5. **Given** a tela de alteração de senha, **When** a senha temporária está errada ou já foi usada,
   **Then** a senha não é alterada e aparece a mensagem "Senha temporária inválida".
6. **Given** um e-mail **não** autorizado, **When** ele é informado na tela de primeiro acesso,
   **Then** aparece a mensagem "Este e-mail não tem acesso ao Luzichat." e nenhuma senha é gerada.
7. **Given** um e-mail autorizado já confirmado, **When** ele é informado na tela de primeiro
   acesso, **Then** nenhuma senha é exibida e aparece a mensagem "Este e-mail já foi confirmado.
   Fale com o administrador para liberar um novo acesso."
8. **Given** um e-mail cuja confirmação foi desmarcada pelo administrador, **When** ele é informado
   de novo na tela de primeiro acesso, **Then** uma nova senha temporária é gerada e exibida, e
   qualquer senha temporária anterior deixa de valer.

---

### User Story 1 - Entrar no Luzichat com e-mail e senha (Priority: P1)

Um amigo do grupo, que já possui acesso concedido pelo proprietário, abre o Luzichat, vê a tela
de login (logo "Luzichat" com o ícone de ondas sonoras, campo de e-mail, campo de senha com botão
de mostrar/ocultar, link "Esqueceu a senha?" e botão "Entrar"), digita suas credenciais e é
levado à tela inicial do aplicativo.

**Why this priority**: sem login não há como acessar nada; o Luzichat é de uso restrito
(Constituição, Princípio I) e esta é a porta de entrada de todas as features futuras.

**Independent Test**: com um usuário previamente cadastrado, abrir o aplicativo, informar
e-mail e senha corretos e confirmar que a tela inicial é exibida; informar credenciais erradas e
confirmar que o acesso é negado com mensagem clara.

**Acceptance Scenarios**:

1. **Given** um usuário não autenticado com acesso concedido, **When** ele informa e-mail e senha
   corretos e aciona "Entrar" (clique ou tecla Enter), **Then** ele é levado à tela inicial e vê
   seu próprio nome e identificador no rodapé da barra lateral.
2. **Given** um usuário na tela de login, **When** ele informa e-mail ou senha incorretos,
   **Then** permanece na tela de login, vê a mensagem "E-mail ou senha inválidos" (sem indicar
   qual dos dois está errado) e a senha digitada é apagada.
3. **Given** um usuário na tela de login, **When** ele tenta entrar com o e-mail vazio, em formato
   inválido ou com a senha vazia, **Then** o envio não acontece e o campo problemático é
   destacado com uma mensagem explicativa.
4. **Given** um usuário digitando a senha, **When** ele aciona o ícone de olho, **Then** a senha
   alterna entre visível e oculta, e o ícone reflete o estado atual.
5. **Given** um usuário que acionou "Entrar", **When** a verificação ainda está em andamento,
   **Then** o botão indica carregamento e não aceita novos cliques até a resposta.

---

### User Story 2 - Ver a tela inicial no estilo do futuro chat (Priority: P2)

Após entrar, o usuário vê uma tela inicial inspirada na segunda imagem de referência, que
antecipa o layout do futuro chat: coluna estreita de servidores à esquerda, barra lateral com
salas de voz e canais de texto, área central de mensagens com cabeçalho do canal e campo de
mensagem, e coluna à direita com membros online e offline.

**Why this priority**: entrega o destino do login e estabelece desde já a estrutura visual sobre
a qual as features centrais (compartilhamento de tela e voz) serão construídas.

**Independent Test**: acessar a tela inicial autenticado e verificar que as quatro regiões do
layout estão presentes, com o conteúdo ilustrativo e os dados do usuário logado.

**Acceptance Scenarios**:

1. **Given** um usuário autenticado, **When** a tela inicial é exibida, **Then** ela apresenta:
   coluna de servidores (logo do app, siglas dos grupos e botão "+"), barra lateral do grupo
   (nome, contagem de online, seção "Salas de voz", seção "Canais de texto"), área central do
   canal selecionado (nome, descrição, ícones de notificação/membros, busca, mensagens agrupadas
   por dia e campo "Mensagem para #canal") e coluna de membros dividida em "Online" e "Offline".
2. **Given** um usuário autenticado, **When** a tela inicial é exibida, **Then** o rodapé da barra
   lateral mostra o avatar (iniciais), nome e identificador do usuário logado, com indicador de
   status online e ícones de microfone, fone e configurações.
3. **Given** a tela inicial exibida, **When** o usuário clica em um canal de texto da barra
   lateral, **Then** o canal fica destacado como selecionado e o cabeçalho da área central passa
   a mostrar o nome desse canal.
4. **Given** a tela inicial exibida, **When** o usuário aciona um controle ainda não
   implementado (entrar em sala de voz, câmera, tela, enviar mensagem, etc.), **Then** nada quebra
   e nenhuma ação real de mídia ou envio é executada.

---

### User Story 3 - Sessão protegida e saída (Priority: P3)

O usuário só vê a tela inicial se estiver autenticado; ao recarregar a página continua logado
enquanto a sessão for válida, e pode sair do aplicativo voltando à tela de login.

**Why this priority**: garante a regra de acesso restrito e uma experiência mínima de sessão,
mas depende das histórias 1 e 2 para ter valor.

**Independent Test**: tentar abrir a tela inicial diretamente sem login (deve ir para o login);
logar, recarregar a página (deve permanecer na tela inicial); sair (deve voltar ao login e não
conseguir retornar pela navegação do navegador).

**Acceptance Scenarios**:

1. **Given** um visitante não autenticado, **When** ele tenta acessar diretamente o endereço da
   tela inicial, **Then** é redirecionado para a tela de login.
2. **Given** um usuário autenticado, **When** ele recarrega a página da tela inicial, **Then**
   continua na tela inicial sem precisar logar novamente, enquanto a sessão for válida.
3. **Given** um usuário autenticado, **When** ele aciona "Sair" no menu do usuário (rodapé da
   barra lateral), **Then** a sessão é encerrada e ele volta à tela de login; usar "voltar" no
   navegador não exibe a tela inicial.
4. **Given** um usuário já autenticado, **When** ele acessa o endereço da tela de login, **Then**
   é levado diretamente à tela inicial.

---

### Edge Cases

- Muitas tentativas erradas seguidas para o mesmo e-mail: bloqueio temporário conforme FR-007.
- Serviço de autenticação indisponível ou sem conexão: a tela de login mostra uma mensagem de
  erro genérica ("Não foi possível concluir agora. Tente novamente.") e mantém o e-mail digitado.
- E-mail digitado com espaços nas pontas ou letras maiúsculas: espaços são removidos e a
  comparação do e-mail não diferencia maiúsculas de minúsculas.
- Sessão encerrada no servidor (logout em outra aba ou remoção manual) enquanto o usuário está na
  tela inicial: na próxima interação que exija autenticação ou ao recarregar, ele é levado ao
  login.
- Usuário que nunca recebeu acesso (e-mail fora da lista de convidados) tentando a tela de
  **login**: recebe a mesma mensagem genérica de credenciais inválidas. (A tela de primeiro acesso,
  ao contrário, informa que o e-mail não tem acesso — ver FR-025.)
- Clique em "Esqueceu a senha?": comportamento conforme FR-009 e FR-026.
- Usuário fecha o modal sem copiar a senha temporária, ou abandona a tela de alteração de senha:
  não consegue gerar outra senha sozinho; precisa pedir ao administrador para desmarcar a
  confirmação do e-mail.
- Usuário autorizado que ainda não concluiu o primeiro acesso tenta entrar na tela de login:
  recebe a mensagem genérica de credenciais inválidas.
- Navegador sem permissão para a área de transferência: o botão "Copiar senha" avisa que não foi
  possível copiar, e a senha continua visível e selecionável no modal para cópia manual.
- Janela estreita (abaixo de 1024 px de largura): a coluna de membros é ocultada primeiro; abaixo
  de 768 px a barra lateral do grupo também é ocultada, mantendo a área central utilizável. A
  tela de login permanece centralizada e utilizável a partir de 360 px.

## Requirements *(mandatory)*

### Functional Requirements

**Tela de login**

- **FR-001**: O sistema DEVE exibir uma tela de login fiel à referência visual: fundo escuro, logo
  "Luzichat" com ícone de ondas sonoras em verde, campos "E-mail" e "Senha" com rótulo sobre a
  borda, link "Esqueceu a senha?" em verde alinhado à direita e botão "Entrar" verde arredondado
  ocupando a largura do formulário.
- **FR-002**: O campo de senha DEVE ter um controle de mostrar/ocultar o conteúdo digitado.
- **FR-003**: O sistema DEVE validar antes do envio que o e-mail não está vazio e tem formato
  válido, e que a senha não está vazia, exibindo a mensagem de erro junto ao campo.
- **FR-004**: O envio DEVE ser possível pelo botão "Entrar" e pela tecla Enter.
- **FR-005**: O sistema DEVE autenticar o usuário comparando e-mail e senha com as contas
  previamente cadastradas pelo proprietário; NÃO DEVE existir opção de criar conta.
- **FR-006**: Em caso de falha de autenticação, o sistema DEVE exibir uma mensagem genérica que
  não revele se o e-mail existe, e DEVE limpar o campo de senha.
- **FR-007**: O sistema DEVE bloquear temporariamente (15 minutos) novas tentativas para um
  e-mail após 5 falhas consecutivas.
- **FR-008**: Enquanto a autenticação estiver em andamento, o botão "Entrar" DEVE indicar
  carregamento e ignorar novos acionamentos.
- **FR-009**: O link "Esqueceu a senha?" DEVE informar que a redefinição de senha é feita pelo
  administrador do grupo (que libera um novo primeiro acesso, ver FR-026). A tela de login DEVE ter
  também um link para a tela "Primeiro acesso".

**Primeiro acesso e alteração de senha**

- **FR-023**: O sistema DEVE oferecer uma tela "Primeiro acesso", acessível a partir da tela de
  login, em que o usuário informa apenas o e-mail.
- **FR-024**: Para um e-mail autorizado e ainda não confirmado, o sistema DEVE gerar uma senha
  temporária, marcar o e-mail como confirmado e exibir a senha num modal com botão "Copiar senha" e
  o aviso de que ela precisa ser copiada para acessar. Gerar uma nova senha temporária invalida a
  anterior.
- **FR-025**: Para um e-mail autorizado já confirmado, o sistema NÃO DEVE gerar nem exibir senha e
  DEVE orientar a falar com o administrador. Para um e-mail não autorizado, DEVE informar que o
  e-mail não tem acesso.
- **FR-026**: O administrador DEVE poder liberar um novo primeiro acesso desmarcando a confirmação
  do e-mail diretamente na base de dados; não há tela de administração nesta feature.
- **FR-027**: A tela de alteração de senha DEVE ter os campos "Senha temporária", "Nova senha" e
  "Confirmar nova senha", exigir que a nova senha tenha no mínimo 8 caracteres e coincida com a
  confirmação, e só salvar se a senha temporária for válida para o e-mail.
- **FR-028**: Ao concluir a troca, o sistema DEVE invalidar a senha temporária e levar o usuário à
  tela de login com o e-mail preenchido. A senha temporária NÃO DEVE servir para entrar na tela de
  login.

**Sessão e acesso**

- **FR-010**: Após autenticação bem-sucedida, o sistema DEVE levar o usuário à tela inicial.
- **FR-011**: A tela inicial e quaisquer dados do usuário DEVEM estar acessíveis somente com
  sessão válida; acesso sem sessão DEVE redirecionar ao login.
- **FR-012**: A sessão DEVE persistir ao recarregar a página, ao fechar e reabrir o navegador e
  ao reiniciar o backend, e só termina quando o usuário sai (FR-013). Expiração da sessão por
  tempo ou inatividade está fora do escopo desta feature (**a fazer futuramente**).
- **FR-013**: O usuário DEVE poder sair (encerrar a sessão) a partir do rodapé da barra lateral,
  voltando à tela de login.
- **FR-014**: Senhas NUNCA DEVEM ser armazenadas ou registradas em texto legível.

**Tela inicial**

- **FR-015**: A tela inicial DEVE seguir o layout de quatro regiões da referência: coluna de
  servidores, barra lateral do grupo, área central do canal e coluna de membros, com o mesmo
  tema escuro e verde da tela de login.
- **FR-016**: A barra lateral DEVE exibir salas de voz (com nome, status/duração e participantes)
  e canais de texto (com indicador de mensagens não lidas), além do rodapé com os dados do
  usuário logado (iniciais, nome, identificador e status online).
- **FR-017**: A área central DEVE exibir o cabeçalho do canal selecionado, uma lista de mensagens
  (avatar com iniciais, nome, horário e texto) separadas por dia, e o campo "Mensagem para
  #canal".
- **FR-018**: A coluna de membros DEVE listar membros agrupados em "Online" e "Offline", com
  contagem, iniciais, nome, atividade/última vez visto e indicador de status.
- **FR-019**: Exceto pelos dados do usuário logado, o conteúdo da tela inicial (grupo, salas,
  canais, mensagens, membros) DEVE ser ilustrativo e fixo nesta feature, e DEVE estar organizado
  de forma a ser substituído por dados reais nas features de chat, voz e compartilhamento de tela.
- **FR-020**: Selecionar um canal de texto DEVE destacá-lo e atualizar o cabeçalho da área
  central; os demais controles (salas de voz, câmera, tela, sair da chamada, envio de mensagem,
  busca, notificações) DEVEM ser exibidos sem executar ações reais.
- **FR-021**: As telas DEVEM se adaptar à largura da janela conforme descrito em Edge Cases.

**Privacidade**

- **FR-022**: As páginas NÃO DEVEM ser indexáveis por buscadores.
- **FR-029**: A lista de e-mails autorizados NÃO DEVE constar em nenhum arquivo versionado; ela é
  fornecida por configuração externa ao subir o ambiente e aplicada pela migration de usuários
  autorizados.

**Ambiente**

- **FR-030**: O projeto DEVE poder ser iniciado por um único comando do docker-compose, que sobe
  o banco de dados, o backend e o frontend num único endereço, aplicando as migrations ao iniciar.

### Key Entities

- **Usuário autorizado**: pessoa cujo e-mail foi cadastrado pela migration de usuários
  autorizados. Atributos: e-mail (único), nome de exibição, identificador (ex.: @luizf),
  iniciais/avatar, senha protegida (ausente até concluir o primeiro acesso), indicador "e-mail
  confirmado" (vira verdadeiro ao exibir a senha temporária; só o administrador volta para falso),
  falhas consecutivas de senha, bloqueado até, status de atividade.
- **Senha temporária**: credencial de uso único ligada a um usuário autorizado, válida apenas na
  tela de alteração de senha. Atributos: valor protegido, momento de criação, se já foi usada.
- **Sessão**: vínculo autenticado entre um usuário e o navegador. Atributos: usuário, momento de
  criação. Sem expiração nesta feature.
- **Controle de tentativas**: não é uma entidade separada; as falhas consecutivas e o momento
  até quando o acesso fica bloqueado são atributos do próprio Usuário autorizado. E-mails que não
  estão na lista não têm tentativas contadas.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um usuário com acesso concedido consegue sair da tela de login e ver a tela inicial
  em menos de 15 segundos, incluindo a digitação das credenciais.
- **SC-002**: 100% das tentativas de abrir a tela inicial sem sessão válida terminam na tela de
  login.
- **SC-003**: 100% das tentativas com credenciais inválidas são recusadas, e a mensagem exibida
  é idêntica para e-mail inexistente e senha incorreta.
- **SC-004**: A tela inicial aparece completa em até 2 segundos após o login bem-sucedido em uma
  conexão doméstica comum.
- **SC-005**: Em revisão lado a lado com as imagens de referência, o proprietário reconhece a
  tela de login como equivalente e a tela inicial como fiel à inspiração (mesmas regiões, tema e
  hierarquia visual).
- **SC-006**: Após recarregar a página com sessão válida, o usuário continua na tela inicial em
  100% dos casos, sem novo login.
- **SC-007**: Um usuário autorizado conclui o primeiro acesso (e-mail → senha temporária → nova
  senha → login) em menos de 3 minutos, sem ajuda do administrador.
- **SC-008**: 100% das senhas temporárias deixam de funcionar após o uso ou após a geração de uma
  nova.
- **SC-009**: A partir de um clone limpo do repositório mais o arquivo de ambiente, o projeto
  inteiro fica acessível com um único comando em menos de 5 minutos.

## Assumptions

- Os usuários autorizados são definidos por e-mail numa migration do backend; os e-mails reais
  vêm de configuração fora do controle de versão e nunca aparecem em commits ou documentos. Telas
  de cadastro, convite e administração de usuários estão fora do escopo.
- O projeto inteiro sobe com um único comando do docker-compose: banco de dados, backend e
  frontend, acessíveis num único endereço (o servidor web do frontend encaminha as chamadas de
  API ao backend). Os e-mails autorizados e demais segredos ficam num arquivo de ambiente fora do
  controle de versão.
- A redefinição automática de senha (por e-mail) está fora do escopo; o link "Esqueceu a senha?"
  apenas orienta a procurar o administrador.
- A autenticação é real desde esta feature (Princípio I); não há login simulado.
- Chat de texto real, salas de voz, compartilhamento de tela, câmera, busca, notificações,
  múltiplos servidores/grupos e status de presença real estão fora do escopo; aparecem apenas
  como conteúdo ilustrativo e controles inertes.
- A interface é em português do Brasil e usa somente tema escuro.
- A tela inicial é a mesma para todos os usuários, exceto pelos dados do próprio usuário no
  rodapé da barra lateral.
- Navegadores alvo são as versões atuais dos navegadores desktop modernos; uso em celular não é
  prioridade, apenas a adaptação de largura descrita.
- A política de bloqueio (5 falhas / 15 min) é um padrão razoável para um grupo pequeno e pode
  ser ajustada no planejamento.
- **A fazer futuramente**: expiração de sessão por tempo ou inatividade.
- Risco aceito: como só e-mails da lista acumulam falhas, a mensagem de bloqueio revela, após 5
  tentativas, que um e-mail está na lista. Isso é coerente com a tela de primeiro acesso, que já
  informa quais e-mails têm acesso.
- Não haverá dois e-mails autorizados com a mesma parte antes do "@"; por isso o identificador
  (@) derivado do e-mail não precisa de regra de desempate.
