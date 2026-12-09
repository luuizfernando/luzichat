import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="name">Luzichat</span>
    <svg class="waves" viewBox="0 0 28 28" width="28" height="28" aria-hidden="true" focusable="false">
      @for (bar of bars; track bar.x) {
        <rect [attr.x]="bar.x" [attr.y]="(28 - bar.h) / 2" width="3" [attr.height]="bar.h" rx="1.5" />
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 10px;
    }
    .name {
      font-size: 30px;
      font-weight: 700;
      letter-spacing: -0.5px;
      color: var(--lz-text);
    }
    .waves {
      fill: var(--lz-green);
    }
  `,
})
export class Logo {
  protected readonly bars = [
    { x: 1, h: 12 },
    { x: 7, h: 20 },
    { x: 13, h: 28 },
    { x: 19, h: 20 },
    { x: 25, h: 12 },
  ] as const;
}
