
export const AVATAR_COLORS = ['blue', 'amber', 'violet', 'pink', 'teal', 'gray'] as const;
export type AvatarColor = (typeof AVATAR_COLORS)[number];

export const MEMBER_STATUSES = ['online', 'offline'] as const;
export type MemberStatus = (typeof MEMBER_STATUSES)[number];

export const VOICE_ROOM_STATES = ['live', 'empty', 'scheduled'] as const;
export type VoiceRoomState = (typeof VOICE_ROOM_STATES)[number];

export const MESSAGE_KINDS = ['text', 'system'] as const;
export type MessageKind = (typeof MESSAGE_KINDS)[number];

export interface Member {
  id: string;
  name: string;
  initials: string;
  color: AvatarColor;
  status: MemberStatus;
  activity: string;
}

export interface ScreenShare {
  presenterId: string;
}

export interface VoiceRoom {
  id: string;
  name: string;
  state: VoiceRoomState;
  durationLabel: string;
  participantIds: readonly string[];
  screenShare?: ScreenShare;
}

export interface Message {
  id: string;
  authorId: string;
  sentAt: string;
  text: string;
  kind: MessageKind;
}

export interface TextChannel {
  id: string;
  name: string;
  topic: string;
  unreadCount: number;
  messages: readonly Message[];
}

export interface WorkspaceSummary {
  id: string;
  name: string;
  initials: string;
}

export interface Workspace extends WorkspaceSummary {
  onlineCount: number;
  memberCount: number;
  voiceRooms: readonly VoiceRoom[];
  textChannels: readonly TextChannel[];
  members: readonly Member[];
}
