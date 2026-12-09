import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { Router } from '@angular/router';

import { AuthApi } from '../../../core/auth/auth-api';
import { SessionStore } from '../../../core/auth/session.store';
import { Avatar } from '../../../shared/avatar/avatar';

@Component({
  selector: 'app-user-menu',
  imports: [MatIconButton, MatIcon, MatMenu, MatMenuItem, MatMenuTrigger, Avatar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './user-menu.html',
  styleUrl: './user-menu.scss',
})
export class UserMenu {
  private readonly api = inject(AuthApi);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);

  protected readonly user = this.session.user;
  protected readonly leaving = signal(false);

  protected logout(): void {
    if (this.leaving()) {
      return;
    }
    this.leaving.set(true);
    const leaveHome = (): void => {
      this.leaving.set(false);
      this.session.clear();
      void this.router.navigate(['/login'], { replaceUrl: true });
    };
    this.api.logout().subscribe({ next: leaveHome, error: leaveHome });
  }
}
