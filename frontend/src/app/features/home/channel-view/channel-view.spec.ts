import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';

import { dayKey } from '../data/day';
import type { Member, TextChannel } from '../data/workspace.models';
import { ChannelView } from './channel-view';

const MEMBERS = new Map<string, Member>([
  ['rafa', { id: 'rafa', name: 'Rafa', initials: 'RA', color: 'pink', status: 'online', activity: '' }],
  ['luiz', { id: 'luiz', name: 'Luiz', initials: 'LF', color: 'blue', status: 'online', activity: '' }],
]);

function channel(today: string): TextChannel {
  return {
    id: 'geral',
    name: 'geral',
    topic: 'Pra combinar o rolê',
    unreadCount: 0,
    messages: [
      { id: '1', authorId: 'rafa', sentAt: `${today}T20:14:00`, text: 'Bora jogar hoje?', kind: 'text' },
      {
        id: '2',
        authorId: 'luiz',
        sentAt: `${today}T20:16:00`,
        text: 'Luiz começou a transmitir a tela em Estudos em grupo',
        kind: 'system',
      },
    ],
  };
}

describe('ChannelView', () => {
  let fixture: ComponentFixture<ChannelView>;
  let el: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(ChannelView);
    fixture.componentRef.setInput('channel', channel(dayKey(new Date())));
    fixture.componentRef.setInput('members', MEMBERS);
    el = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('cabeçalho com nome e tópico do canal', () => {
    expect(el.querySelector('h1')?.textContent).toContain('geral');
    expect(el.querySelector('.bar__topic')?.textContent).toContain('Pra combinar o rolê');
  });

  it('separador "Hoje" e mensagem de texto com autor, horário e texto', () => {
    expect(el.querySelector('[role="separator"]')?.textContent).toContain('Hoje');
    const message = el.querySelector('article.message');
    expect(message?.textContent).toContain('Rafa');
    expect(message?.textContent).toContain('20:14');
    expect(message?.textContent).toContain('Bora jogar hoje?');
    expect(message?.querySelector('app-avatar')?.textContent).toContain('RA');
  });

  it('mensagem de sistema vira aviso com "Assistir"', () => {
    const notice = el.querySelector('.notice');
    expect(notice?.textContent).toContain('Luiz começou a transmitir a tela em Estudos em grupo');
    expect(notice?.querySelector('button')?.textContent).toContain('Assistir');
    expect(el.querySelectorAll('article.message')).toHaveLength(1);
  });

  it('separador mostra "Ontem" para mensagens do dia anterior', async () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    fixture.componentRef.setInput('channel', channel(dayKey(yesterday)));
    await fixture.whenStable();
    expect(el.querySelector('[role="separator"]')?.textContent).toContain('Ontem');
  });

  it('composer "Mensagem para #canal" não envia nada', async () => {
    const input = el.querySelector<HTMLInputElement>('.composer__input');
    expect(input?.placeholder).toBe('Mensagem para #geral');
    expect(input?.getAttribute('aria-label')).toBe('Mensagem para #geral');
    const submit = new Event('submit', { cancelable: true });
    el.querySelector('form')?.dispatchEvent(submit);
    await fixture.whenStable();
    expect(submit.defaultPrevented).toBe(true);
    expect(el.querySelectorAll('article.message')).toHaveLength(1);
  });
});
