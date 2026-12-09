import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import type { AuthUser } from './auth.models';
import { AuthApi } from './auth-api';

@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly api = inject(AuthApi);
  private readonly currentUser = signal<AuthUser | null>(null);

  readonly user = this.currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUser() !== null);

  async load(): Promise<void> {
    try {
      this.currentUser.set(await firstValueFrom(this.api.session()));
    } catch {
      this.currentUser.set(null);
    }
  }

  setUser(user: AuthUser): void {
    this.currentUser.set(user);
  }

  clear(): void {
    this.currentUser.set(null);
  }
}
