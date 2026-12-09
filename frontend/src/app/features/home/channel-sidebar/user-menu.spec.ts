import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AuthApi } from '../../../core/auth/auth-api';
import type { AuthUser } from '../../../core/auth/auth.models';
import { SessionStore } from '../../../core/auth/session.store';
import { UserMenu } from './user-menu';

const USER: AuthUser = {
  id: 1,
  email: 'user1@example.com',
  displayName: 'User1',
  handle: '@user1',
  initials: 'US',
};

describe('UserMenu', () => {
  const logout = vi.fn();
  const clear = vi.fn();
  let fixture: ComponentFixture<UserMenu>;
  let navigate: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    logout.mockReset();
    clear.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthApi, useValue: { logout } },
        { provide: SessionStore, useValue: { user: signal(USER), clear } },
      ],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(UserMenu);
    await fixture.whenStable();
  });

  async function clickSair(): Promise<void> {
    const el = fixture.nativeElement as HTMLElement;
    el.querySelector<HTMLButtonElement>('button[aria-label="Menu do usuário"]')?.click();
    await fixture.whenStable();
    const sair = Array.from(document.querySelectorAll<HTMLButtonElement>('[mat-menu-item]')).find(
      (item) => item.textContent?.includes('Sair'),
    );
    expect(sair).toBeDefined();
    sair?.click();
    await fixture.whenStable();
  }

  it('"Sair" chama logout, limpa a sessão e vai para /login substituindo o histórico', async () => {
    logout.mockReturnValue(of(undefined));
    await clickSair();
    expect(logout).toHaveBeenCalledTimes(1);
    expect(clear).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/login'], { replaceUrl: true });
  });

  it('mesmo com erro no backend, sai da tela inicial', async () => {
    logout.mockReturnValue(throwError(() => ({ code: 'UNAUTHENTICATED', message: 'x' })));
    await clickSair();
    expect(clear).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/login'], { replaceUrl: true });
  });
});
