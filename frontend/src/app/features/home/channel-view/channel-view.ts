import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatToolbar } from '@angular/material/toolbar';

import { Avatar } from '../../../shared/avatar/avatar';
import { dayLabel } from '../data/day';
import type { Member, Message, TextChannel } from '../data/workspace.models';

interface DayGroup {
  key: string;
  label: string;
  messages: Message[];
}

@Component({
  selector: 'app-channel-view',
  imports: [DatePipe, MatToolbar, MatButton, MatIconButton, MatIcon, Avatar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './channel-view.html',
  styleUrl: './channel-view.scss',
})
export class ChannelView {
  readonly channel = input.required<TextChannel>();
  readonly members = input.required<ReadonlyMap<string, Member>>();

  protected readonly days = computed(() => {
    const today = new Date();
    const groups: DayGroup[] = [];
    for (const message of this.channel().messages) {
      const key = message.sentAt.slice(0, 10);
      let group = groups.at(-1);
      if (group?.key !== key) {
        group = { key, label: dayLabel(key, today), messages: [] };
        groups.push(group);
      }
      group.messages.push(message);
    }
    return groups;
  });

  protected preventSubmit(event: Event): void {
    event.preventDefault();
  }
}
