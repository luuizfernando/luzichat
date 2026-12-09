import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthApi } from '../../../core/auth/auth-api';
import type { AuthUser } from '../../../core/auth/auth.models';
import { SessionStore } from '../../../core/auth/session.store';
import { createMockWorkspace } from '../data/mock-workspace';
import type { Member } from '../data/workspace.models';
import { ChannelSidebar } from './channel-sidebar';

const USER: AuthUser = {
  id: 1,
  email: 'user1@example.com',
  displayName: 'User1',
  handle: '@user1',
  initials: 'US',
};

describe('ChannelSidebar', () => {
  let fixture: ComponentFixture<ChannelSidebar>;
  let el: HTMLElement;
  const selected = vi.fn();

  beforeEach(async () => {
    selected.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthApi, useValue: { logout: vi.fn() } },
        { provide: SessionStore, useValue: { user: signal(USER), clear: vi.fn() } },
      ],
    });
    const workspace = createMockWorkspace(new Date());
    fixture = TestBed.createComponent(ChannelSidebar);
    fixture.componentRef.setInput('workspace', workspace);
    fixture.componentRef.setInput(
      'members',
      new Map<string, Member>(workspace.members.map((m) => [m.id, m])),
    );
    fixture.componentRef.setInput('selectedChannelId', 'geral');
    fixture.componentInstance.channelSelected.subscribe(selected);
    el = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  function channelButtons(): HTMLAnchorElement[] {
    return Array.from(el.querySelectorAll<HTMLAnchorElement>('a.channel'));
  }

  it('mostra cabeçalho do grupo com contagem online', () => {
    expect(el.querySelector('.group__name')?.textContent).toContain('Galera da Facul');
    expect(el.querySelector('.group__count')?.textContent).toContain('5 de 7 online');
  });

  it('lista salas de voz com estado, duração e participantes', () => {
    const rooms = Array.from(el.querySelectorAll<HTMLElement>('.room'));
    expect(rooms.map((r) => r.querySelector('.room__name')?.textContent?.trim())).toEqual([
      'Estudos em grupo',
      'Jogatina',
      'Lobby',
      'Cinema de sexta',
    ]);
    expect(rooms.map((r) => r.getAttribute('data-state'))).toEqual([
      'live',
      'live',
      'empty',
      'scheduled',
    ]);
    expect(rooms[0].querySelector('.room__meta')?.textContent).toContain('47 min');
    expect(rooms[0].querySelector('.room__names')?.textContent).toContain('Luiz, Bia e Teles');
    expect(rooms[0].textContent).toContain('Tela de Luiz');
    expect(rooms[1].querySelector('.room__names')?.textContent).toContain('Rafa e Duda');
    expect(rooms[2].textContent).toContain('vazia');
    expect(rooms[3].textContent).toContain('sex, 21h');
  });

  it('badge aparece somente em canais com mensagens não lidas', () => {
    const [geral, links, estudos] = channelButtons();
    expect(geral.querySelector('.mat-badge-content')).toBeNull();
    expect(links.querySelector('.mat-badge-content')?.textContent?.trim()).toBe('3');
    expect(estudos.querySelector('.mat-badge-content')).toBeNull();
  });

  it('destaca o canal selecionado e emite seleção no clique', async () => {
    const [geral, links] = channelButtons();
    expect(geral.getAttribute('aria-current')).toBe('page');
    expect(links.getAttribute('aria-current')).toBeNull();

    links.click();
    expect(selected).toHaveBeenCalledWith('links-e-memes');

    fixture.componentRef.setInput('selectedChannelId', 'links-e-memes');
    await fixture.whenStable();
    expect(links.getAttribute('aria-current')).toBe('page');
    expect(geral.getAttribute('aria-current')).toBeNull();
  });

  it('painel de chamada exibe a transmissão com controles inertes', () => {
    const call = el.querySelector<HTMLElement>('.call');
    expect(call?.textContent).toContain('Transmitindo sua tela');
    expect(call?.textContent).toContain('Estudos em grupo');
    const buttons = Array.from(call?.querySelectorAll('button') ?? []);
    const labels = buttons.map((b) => {
      const clone = b.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('mat-icon').forEach((icon) => icon.remove());
      return clone.textContent?.trim();
    });
    expect(labels).toEqual(['Câmera', 'Tela', 'Sair']);
    expect(buttons[2].getAttribute('aria-label')).toBe('Sair da chamada');
    buttons.forEach((b) => b.click());
    expect(selected).not.toHaveBeenCalled();
  });

  it('rodapé mostra o usuário do SessionStore', () => {
    const footer = el.querySelector('app-user-menu');
    expect(footer?.textContent).toContain('User1');
    expect(footer?.textContent).toContain('@user1');
    expect(footer?.textContent).toContain('US');
  });
});
