import { dayKey } from './day';
import type { Member, Message, TextChannel, Workspace, WorkspaceSummary } from './workspace.models';

export const MOCK_SERVERS: readonly WorkspaceSummary[] = [
  { id: 'galera-da-facul', name: 'Galera da Facul', initials: 'GF' },
  { id: 'cs', name: 'Clube de Séries', initials: 'CS' },
  { id: 'fa', name: 'Família', initials: 'FA' },
];

const MEMBERS: readonly Member[] = [
  { id: 'luiz', name: 'Luiz', initials: 'LF', color: 'blue', status: 'online', activity: 'Transmitindo a tela' },
  { id: 'bia', name: 'Bia', initials: 'BI', color: 'amber', status: 'online', activity: 'Em Estudos em grupo' },
  { id: 'teles', name: 'Teles', initials: 'TE', color: 'violet', status: 'online', activity: 'Em Estudos em grupo' },
  { id: 'rafa', name: 'Rafa', initials: 'RA', color: 'pink', status: 'online', activity: 'Em Jogatina' },
  { id: 'duda', name: 'Duda', initials: 'DU', color: 'teal', status: 'online', activity: 'Em Jogatina' },
  { id: 'caio', name: 'Caio', initials: 'CA', color: 'gray', status: 'offline', activity: 'Visto há 2 h' },
  { id: 'nina', name: 'Nina', initials: 'NI', color: 'gray', status: 'offline', activity: 'Visto ontem' },
];

function messagesOn(day: string, prefix: string, items: readonly Omit<Message, 'id' | 'sentAt'>[], times: readonly string[]): Message[] {
  return items.map((item, i) => ({ ...item, id: `${prefix}-${i + 1}`, sentAt: `${day}T${times[i] ?? '20:00'}:00` }));
}

function channels(day: string): TextChannel[] {
  return [
    {
      id: 'geral',
      name: 'geral',
      topic: 'Pra combinar o rolê e jogar conversa fora',
      unreadCount: 0,
      messages: messagesOn(
        day,
        'geral',
        [
          { authorId: 'rafa', kind: 'text', text: 'Bora jogar hoje? Já abri a Jogatina.' },
          { authorId: 'bia', kind: 'text', text: 'bora! só termino uma lista de cálculo e já colo' },
          { authorId: 'luiz', kind: 'system', text: 'Luiz começou a transmitir a tela em Estudos em grupo' },
          {
            authorId: 'luiz',
            kind: 'text',
            text: 'Tô mostrando o app novo lá em Estudos. A parte de compartilhar tela já tá funcionando, quem quiser ver é só chegar',
          },
          { authorId: 'teles', kind: 'text', text: 'indo! manda o link do repositório aqui' },
          { authorId: 'duda', kind: 'text', text: 'entro na Jogatina em 2 min' },
        ],
        ['20:14', '20:15', '20:16', '20:17', '20:18', '20:20'],
      ),
    },
    {
      id: 'links-e-memes',
      name: 'links-e-memes',
      topic: 'Tudo que for engraçado ou útil',
      unreadCount: 3,
      messages: messagesOn(
        day,
        'links',
        [
          { authorId: 'caio', kind: 'text', text: 'olha esse vídeo de gato tocando teclado' },
          { authorId: 'nina', kind: 'text', text: 'kkkkkk mandei pro grupo da família' },
          { authorId: 'rafa', kind: 'text', text: 'achei um artigo bom sobre WebRTC pra quem tá no projeto' },
        ],
        ['18:02', '18:10', '19:41'],
      ),
    },
    {
      id: 'estudos',
      name: 'estudos',
      topic: 'Listas, provas e resumos',
      unreadCount: 0,
      messages: messagesOn(
        day,
        'estudos',
        [
          { authorId: 'bia', kind: 'text', text: 'alguém já fez a lista 4 de cálculo?' },
          { authorId: 'teles', kind: 'text', text: 'fiz até a 7, depois a gente compara' },
        ],
        ['16:30', '16:45'],
      ),
    },
  ];
}

export function createMockWorkspace(today: Date): Workspace {
  const day = dayKey(today);
  return {
    id: 'galera-da-facul',
    name: 'Galera da Facul',
    initials: 'GF',
    onlineCount: 5,
    memberCount: 7,
    voiceRooms: [
      {
        id: 'estudos-em-grupo',
        name: 'Estudos em grupo',
        state: 'live',
        durationLabel: '47 min',
        participantIds: ['luiz', 'bia', 'teles'],
        screenShare: { presenterId: 'luiz' },
      },
      { id: 'jogatina', name: 'Jogatina', state: 'live', durationLabel: '1h 12min', participantIds: ['rafa', 'duda'] },
      { id: 'lobby', name: 'Lobby', state: 'empty', durationLabel: 'vazia', participantIds: [] },
      { id: 'cinema-de-sexta', name: 'Cinema de sexta', state: 'scheduled', durationLabel: 'sex, 21h', participantIds: [] },
    ],
    textChannels: channels(day),
    members: MEMBERS,
  };
}
