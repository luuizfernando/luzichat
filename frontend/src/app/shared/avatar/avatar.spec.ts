import { TestBed } from '@angular/core/testing';

import { Avatar } from './avatar';

describe('Avatar', () => {
  async function render(inputs: Record<string, unknown>): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(Avatar);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('mostra as iniciais e a cor', async () => {
    const el = await render({ initials: 'BI', color: 'amber' });
    expect(el.textContent?.trim()).toBe('BI');
    expect(el.getAttribute('data-color')).toBe('amber');
  });

  it('sem rótulo é decorativo', async () => {
    const el = await render({ initials: 'BI' });
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(el.getAttribute('role')).toBeNull();
  });

  it('indicador online/offline e rótulo acessível com o status', async () => {
    const online = await render({ initials: 'LF', status: 'online', label: 'Luiz' });
    expect(online.querySelector('.status')?.getAttribute('data-status')).toBe('online');
    expect(online.getAttribute('role')).toBe('img');
    expect(online.getAttribute('aria-label')).toBe('Luiz (online)');

    const offline = await render({ initials: 'CA', status: 'offline' });
    expect(offline.querySelector('.status')?.getAttribute('data-status')).toBe('offline');
  });

  it('sem status não mostra indicador', async () => {
    const el = await render({ initials: 'GF' });
    expect(el.querySelector('.status')).toBeNull();
  });
});
