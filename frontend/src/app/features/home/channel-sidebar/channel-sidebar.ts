import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatBadge } from '@angular/material/badge';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatCard } from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';
import { MatListItem, MatListItemMeta, MatNavList } from '@angular/material/list';

import { Avatar } from '../../../shared/avatar/avatar';
import type { Member, VoiceRoom, Workspace } from '../data/workspace.models';
import { UserMenu } from './user-menu';

interface VoiceRoomView {
  room: VoiceRoom;
  participants: Member[];
  names: string;
  presenter: Member | undefined;
}

const names = new Intl.ListFormat('pt-BR', { style: 'long', type: 'conjunction' });

@Component({
  selector: 'app-channel-sidebar',
  imports: [
    MatBadge,
    MatButton,
    MatIconButton,
    MatCard,
    MatIcon,
    MatNavList,
    MatListItem,
    MatListItemMeta,
    Avatar,
    UserMenu,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './channel-sidebar.html',
  styleUrl: './channel-sidebar.scss',
})
export class ChannelSidebar {
  readonly workspace = input.required<Workspace>();
  readonly members = input.required<ReadonlyMap<string, Member>>();
  readonly selectedChannelId = input.required<string>();
  readonly channelSelected = output<string>();

  protected readonly rooms = computed(() =>
    this.workspace().voiceRooms.map((room): VoiceRoomView => {
      const participants = room.participantIds
        .map((id) => this.members().get(id))
        .filter((member): member is Member => member !== undefined);
      const presenterId = room.screenShare?.presenterId;
      return {
        room,
        participants,
        names: names.format(participants.map((member) => member.name)),
        presenter: presenterId === undefined ? undefined : this.members().get(presenterId),
      };
    }),
  );

  protected readonly screenSharingRoom = computed(() =>
    this.workspace().voiceRooms.find((room) => room.screenShare !== undefined),
  );

  protected selectChannel(event: Event, channelId: string): void {
    event.preventDefault();
    this.channelSelected.emit(channelId);
  }
}
