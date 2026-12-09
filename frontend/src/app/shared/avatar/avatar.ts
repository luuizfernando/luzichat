import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import type { AvatarColor, MemberStatus } from '../../features/home/data/workspace.models';

const STATUS_TEXT: Record<MemberStatus, string> = { online: 'online', offline: 'offline' };

@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './avatar.html',
  styleUrl: './avatar.scss',
  host: {
    '[attr.data-color]': 'color()',
    '[attr.data-size]': 'size()',
    '[attr.role]': 'label() ? "img" : null',
    '[attr.aria-label]': 'accessibleLabel()',
    '[attr.aria-hidden]': 'label() ? null : "true"',
  },
})
export class Avatar {
  readonly initials = input.required<string>();
  readonly color = input<AvatarColor>('gray');
  readonly status = input<MemberStatus>();
  readonly size = input<'sm' | 'md'>('md');
  readonly label = input<string>();

  protected readonly accessibleLabel = computed(() => {
    const label = this.label();
    const status = this.status();
    if (label === undefined) {
      return null;
    }
    return status === undefined ? label : `${label} (${STATUS_TEXT[status]})`;
  });
}
