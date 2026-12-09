import { TestBed } from '@angular/core/testing';
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Router, UrlTree, provideRouter } from '@angular/router';

import { authGuard, guestGuard } from './auth.guards';
import { SessionStore } from './session.store';

describe('auth guards', () => {
  let store: SessionStore;
  const route = {} as ActivatedRouteSnapshot;
  const state = {} as RouterStateSnapshot;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    store = TestBed.inject(SessionStore);
  });

  function run(guard: typeof authGuard): unknown {
    return TestBed.runInInjectionContext(() => guard(route, state));
  }

  function url(result: unknown): string {
    expect(result).toBeInstanceOf(UrlTree);
    return TestBed.inject(Router).serializeUrl(result as UrlTree);
  }

  it('authGuard sem sessão redireciona para /login', () => {
    expect(url(run(authGuard))).toBe('/login');
  });

  it('authGuard com sessão libera', () => {
    store.setUser({ id: 1, email: 'u@example.com', displayName: 'U', handle: '@u', initials: 'U' });
    expect(run(authGuard)).toBe(true);
  });

  it('guestGuard sem sessão libera', () => {
    expect(run(guestGuard)).toBe(true);
  });

  it('guestGuard com sessão redireciona para /', () => {
    store.setUser({ id: 1, email: 'u@example.com', displayName: 'U', handle: '@u', initials: 'U' });
    expect(url(run(guestGuard))).toBe('/');
  });
});
