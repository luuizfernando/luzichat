import { TestBed } from '@angular/core/testing';

import type { Member } from '../data/workspace.models';
import { MemberList } from './member-list';

const MEMBERS: Member[] = [
  {
    id: 'luiz',
    name: 'Luiz',
    initials: 'LF',
    color: 'blue',
    status: 'online',
    activity: 'Transmitindo a tela',
  },
  {
    id: 'bia',
    name: 'Bia',
    initials: 'BI',
    color: 'amber',
    status: 'online',
    activity: 'Em Estudos em grupo',
  },
  {
    id: 'caio',
    name: 'Caio',
    initials: 'CA',
    color: 'gray',
    status: 'offline',
    activity: 'Visto há 2 h',
  },
];

describe('MemberList', () => {
  it('agrupa em "Online N" e "Offline N" com nome, atividade e status', async () => {
    const fixture = TestBed.createComponent(MemberList);
    fixture.componentRef.setInput('members', MEMBERS);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const titles = Array.from(el.querySelectorAll('h3')).map((h) => h.textContent?.trim());
    expect(titles).toEqual(['Online 2', 'Offline 1']);

    const online = el.querySelector('[data-group="online"]');
    expect(online?.textContent).toContain('Luiz');
    expect(online?.textContent).toContain('Transmitindo a tela');
    const offline = el.querySelector('[data-group="offline"]');
    expect(offline?.textContent).toContain('Caio');
    expect(offline?.textContent).toContain('Visto há 2 h');
    expect(offline?.querySelector('.status')?.getAttribute('data-status')).toBe('offline');
  });
});
