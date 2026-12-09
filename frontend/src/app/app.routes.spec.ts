import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, throwError } from 'rxjs';

import { routes } from './app.routes';
import { AuthApi } from './core/auth/auth-api';
import type { AuthUser } from './core/auth/auth.models';
import { SessionStore } from './core/auth/session.store';

const USER: AuthUser = {
  id: 1,
  email: 'user1@example.com',
  displayName: 'User1',
  handle: '@user1',
  initials: 'US',
};

describe('rotas da aplicação', () => {
  const session = vi.fn();

  async function setup(user: AuthUser | null): Promise<RouterTestingHarness> {
    session.mockReset();
    session.mockReturnValue(
      user === null
        ? throwError(() => ({ code: 'UNAUTHENTICATED', message: 'Sessão ausente' }))
        : of(user),
    );
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: AuthApi, useValue: { session, logout: vi.fn(() => of(undefined)) } },
      ],
    });
    await TestBed.inject(SessionStore).load();
    return RouterTestingHarness.create();
  }

  function url(): string {
    return TestBed.inject(Router).url;
  }

  it('sem sessão, "/" leva a /login', async () => {
    const harness = await setup(null);
    await harness.navigateByUrl('/');
    expect(url()).toBe('/login');
    expect(harness.routeNativeElement?.querySelector('app-login-page, form')).not.toBeNull();
  });

  it('sem sessão, rota desconhecida também termina em /login', async () => {
    const harness = await setup(null);
    await harness.navigateByUrl('/qualquer-coisa');
    expect(url()).toBe('/login');
  });

  it('com sessão, /login leva a /', async () => {
    const harness = await setup(USER);
    await harness.navigateByUrl('/login');
    expect(url()).toBe('/');
  });

  it('sessão carregada na inicialização mantém "/" após recarregar', async () => {
    const harness = await setup(USER);
    await harness.navigateByUrl('/');
    expect(url()).toBe('/');
    expect(session).toHaveBeenCalledTimes(1);
    expect(harness.routeNativeElement?.textContent).toContain('Galera da Facul');
  });

  it('com sessão, telas de primeiro acesso redirecionam para /', async () => {
    const harness = await setup(USER);
    await harness.navigateByUrl('/primeiro-acesso');
    expect(url()).toBe('/');
  });
});
