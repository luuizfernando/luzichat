import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import type { AuthUser } from './auth.models';
import { AuthApi } from './auth-api';
import { SessionStore } from './session.store';

const USER: AuthUser = {
  id: 1,
  email: 'user1@example.com',
  displayName: 'User1',
  handle: '@user1',
  initials: 'US',
};

describe('SessionStore', () => {
  const session = vi.fn();

  function setup(): SessionStore {
    TestBed.configureTestingModule({ providers: [{ provide: AuthApi, useValue: { session } }] });
    return TestBed.inject(SessionStore);
  }

  beforeEach(() => session.mockReset());

  it('começa sem usuário', () => {
    const store = setup();
    expect(store.user()).toBeNull();
    expect(store.isAuthenticated()).toBe(false);
  });

  it('load() com 200 guarda o usuário', async () => {
    session.mockReturnValue(of(USER));
    const store = setup();
    await store.load();
    expect(store.user()).toEqual(USER);
    expect(store.isAuthenticated()).toBe(true);
  });

  it('load() com 401 deixa sem usuário e não rejeita', async () => {
    session.mockReturnValue(throwError(() => ({ code: 'UNAUTHENTICATED', message: '' })));
    const store = setup();
    await expect(store.load()).resolves.toBeUndefined();
    expect(store.isAuthenticated()).toBe(false);
  });

  it('setUser e clear', () => {
    const store = setup();
    store.setUser(USER);
    expect(store.isAuthenticated()).toBe(true);
    store.clear();
    expect(store.user()).toBeNull();
  });
});
