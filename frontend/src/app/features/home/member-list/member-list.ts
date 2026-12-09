import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { Avatar } from '../../../shared/avatar/avatar';
import type { Member } from '../data/workspace.models';

@Component({
  selector: 'app-member-list',
  imports: [Avatar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './member-list.html',
  styleUrl: './member-list.scss',
})
export class MemberList {
  readonly members = input.required<readonly Member[]>();

  protected readonly groups = computed(() => [
    { id: 'online', title: 'Online', members: this.members().filter((m) => m.status === 'online') },
    {
      id: 'offline',
      title: 'Offline',
      members: this.members().filter((m) => m.status === 'offline'),
    },
  ]);
}
