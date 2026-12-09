import { Injectable, computed, signal } from '@angular/core';

import { MOCK_SERVERS, createMockWorkspace } from './data/mock-workspace';
import type { Member } from './data/workspace.models';

@Injectable()
export class WorkspaceStore {
  private readonly selectedId = signal('geral');

  readonly servers = MOCK_SERVERS;
  readonly workspace = signal(createMockWorkspace(new Date())).asReadonly();
  readonly selectedChannelId = this.selectedId.asReadonly();
  readonly selectedChannel = computed(() => {
    const channels = this.workspace().textChannels;
    return channels.find((channel) => channel.id === this.selectedId()) ?? channels[0];
  });
  readonly membersById = computed(
    (): ReadonlyMap<string, Member> => new Map(this.workspace().members.map((m) => [m.id, m])),
  );

  selectChannel(id: string): void {
    if (this.workspace().textChannels.some((channel) => channel.id === id)) {
      this.selectedId.set(id);
    }
  }
}
