import { TestBed } from '@angular/core/testing';

import { Logo } from './logo';

describe('Logo', () => {
  it('mostra o nome e o ícone de ondas decorativo', () => {
    const fixture = TestBed.createComponent(Logo);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Luzichat');
    expect(el.querySelectorAll('svg rect').length).toBe(5);
    expect(el.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });
});
