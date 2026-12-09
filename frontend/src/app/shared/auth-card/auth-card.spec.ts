import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { AuthCard } from './auth-card';

@Component({
  imports: [AuthCard],
  template: `<app-auth-card heading="Primeiro acesso"><form id="conteudo"></form></app-auth-card>`,
})
class Host {}

describe('AuthCard', () => {
  it('mostra logo, título e o conteúdo projetado', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('app-logo')).not.toBeNull();
    expect(el.querySelector('h1')?.textContent).toBe('Primeiro acesso');
    expect(el.querySelector('#conteudo')).not.toBeNull();
  });

  it('sem título não renderiza h1', () => {
    const fixture = TestBed.createComponent(AuthCard);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('h1')).toBeNull();
  });
});
