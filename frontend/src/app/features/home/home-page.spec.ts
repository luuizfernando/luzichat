import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { AuthApi } from '../../core/auth/auth-api';
import type { AuthUser } from '../../core/auth/auth.models';
import { SessionStore } from '../../core/auth/session.store';
import { HomePage } from './home-page';

const USER: AuthUser = {
  id: 1,
  email: 'user1@example.com',
  displayName: 'User1',
  handle: '@user1',
  initials: 'US',
};

describe('HomePage', () => {
  const getUserMedia = vi.fn();
  const getDisplayMedia = vi.fn();
  const original = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices');

  beforeEach(() => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia, getDisplayMedia },
    });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthApi, useValue: { logout: vi.fn(() => of(undefined)) } },
        { provide: SessionStore, useValue: { user: signal(USER), clear: vi.fn() } },
      ],
    });
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  afterEach(() => {
    if (original === undefined) {
      Reflect.deleteProperty(navigator, 'mediaDevices');
    } else {
      Object.defineProperty(navigator, 'mediaDevices', original);
    }
  });

  it('renderiza as quatro regiões', async () => {
    const fixture = TestBed.createComponent(HomePage);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-server-rail nav[aria-label="Grupos"]')).not.toBeNull();
    expect(el.querySelector('app-channel-sidebar')).not.toBeNull();
    expect(el.querySelector('main app-channel-view')).not.toBeNull();
    expect(el.querySelector('app-member-list')).not.toBeNull();
    expect(el.querySelector('h1')?.textContent).toContain('geral');
  });

  it('selecionar um canal atualiza a área central', async () => {
    const fixture = TestBed.createComponent(HomePage);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const estudos = Array.from(el.querySelectorAll<HTMLAnchorElement>('a.channel')).find((b) =>
      b.textContent?.includes('estudos'),
    );
    estudos?.click();
    await fixture.whenStable();
    expect(el.querySelector('h1')?.textContent).toContain('estudos');
  });

  it('nenhum controle acessa câmera, microfone ou tela', async () => {
    const fixture = TestBed.createComponent(HomePage);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const buttons = Array.from(el.querySelectorAll<HTMLButtonElement>('button')).filter(
      (b) => b.getAttribute('aria-label') !== 'Menu do usuário',
    );
    expect(buttons.length).toBeGreaterThan(10);
    for (const button of buttons) {
      button.click();
    }
    await fixture.whenStable();
    expect(getUserMedia).not.toHaveBeenCalled();
    expect(getDisplayMedia).not.toHaveBeenCalled();
  });
});
