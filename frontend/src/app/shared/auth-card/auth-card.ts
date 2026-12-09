import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Logo } from '../logo/logo';

@Component({
  selector: 'app-auth-card',
  imports: [Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="card">
      <app-logo />
      @if (heading()) {
        <h1 class="heading">{{ heading() }}</h1>
      }
      <ng-content />
    </main>
  `,
  styles: `
    :host {
      display: flex;
      min-height: 100dvh;
      align-items: center;
      justify-content: center;
      padding: 24px 16px;
      box-sizing: border-box;
    }
    .card {
      display: flex;
      width: 100%;
      max-width: 360px;
      flex-direction: column;
      align-items: center;
      gap: 32px;
    }
    .heading {
      margin: -8px 0 0;
      font: var(--mat-sys-title-large);
      color: var(--lz-text);
    }
  `,
})
export class AuthCard {
  readonly heading = input<string>();
}
