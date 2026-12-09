import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatTooltip } from '@angular/material/tooltip';

import type { WorkspaceSummary } from '../data/workspace.models';

@Component({
  selector: 'app-server-rail',
  imports: [MatTooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './server-rail.html',
  styleUrl: './server-rail.scss',
})
export class ServerRail {
  readonly servers = input.required<readonly WorkspaceSummary[]>();
  readonly activeId = input.required<string>();
}
