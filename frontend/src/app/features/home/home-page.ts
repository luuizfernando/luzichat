import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ChannelSidebar } from './channel-sidebar/channel-sidebar';
import { ChannelView } from './channel-view/channel-view';
import { MemberList } from './member-list/member-list';
import { ServerRail } from './server-rail/server-rail';
import { WorkspaceStore } from './workspace.store';

@Component({
  selector: 'app-home-page',
  imports: [ServerRail, ChannelSidebar, ChannelView, MemberList],
  providers: [WorkspaceStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
})
export class HomePage {
  protected readonly store = inject(WorkspaceStore);
}
