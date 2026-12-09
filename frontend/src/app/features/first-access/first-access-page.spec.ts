import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { Router, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';

import { AuthApi } from '../../core/auth/auth-api';
import type { ApiError } from '../../core/auth/auth.models';
import { FirstAccessPage } from './first-access-page';
import { TemporaryPasswordDialog } from './temporary-password-dialog';

describe('FirstAccessPage', () => {
  const firstAccess = vi.fn();
  const open = vi.fn();
  let fixture: ComponentFixture<FirstAccessPage>;
  let el: HTMLElement;
  let navigate: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    firstAccess.mockReset();
    open.mockReset().mockReturnValue({ afterClosed: () => of(undefined) });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthApi, useValue: { firstAccess } },
        { provide: MatDialog, useValue: { open } },
      ],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(FirstAccessPage);
    el = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  async function typeEmail(value: string): Promise<void> {
    const input = el.querySelector<HTMLInputElement>('input[type="email"]');
    if (input === null) throw new Error('campo de e-mail ausente');
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function submit(): Promise<void> {
    el.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    await fixture.whenStable();
  }

  it('mostra texto, campo e link para o login', () => {
    expect(el.querySelector('h1')).toBeNull();
    expect(el.textContent).toContain('Informe o e-mail autorizado para gerar sua senha temporária.');
    expect(el.querySelector('a')?.textContent).toContain('Voltar ao login');
    expect(el.querySelector('button[type="submit"]')?.textContent).toContain('Confirmar e-mail');
  });

  it('valida e-mail vazio e inválido sem chamar a API', async () => {
    await submit();
    expect(el.textContent).toContain('Informe seu e-mail');

    await typeEmail('abc');
    await submit();
    expect(el.textContent).toContain('E-mail inválido');
    expect(firstAccess).not.toHaveBeenCalled();
  });

  it('em sucesso abre o modal (sem fechar por Esc) e segue para /alterar-senha com o e-mail', async () => {
    firstAccess.mockReturnValue(
      of({ email: 'user1@example.com', temporaryPassword: 'Abc23456Defg' }),
    );
    await typeEmail('  user1@example.com ');
    await submit();

    expect(firstAccess).toHaveBeenCalledWith('user1@example.com');
    expect(open).toHaveBeenCalledWith(
      TemporaryPasswordDialog,
      expect.objectContaining({
        data: { temporaryPassword: 'Abc23456Defg' },
        disableClose: true,
      }),
    );
    expect(navigate).toHaveBeenCalledWith(['/alterar-senha'], {
      state: { email: 'user1@example.com' },
    });
  });

  it.each([
    ['NOT_AUTHORIZED', 'Este e-mail não tem acesso ao Luzichat.'],
    [
      'ALREADY_CONFIRMED',
      'Este e-mail já foi confirmado. Fale com o administrador para liberar um novo acesso.',
    ],
    ['UNKNOWN', 'Não foi possível concluir agora. Tente novamente.'],
  ] as const)('mostra a mensagem de %s', async (code, message) => {
    const error: ApiError = { code, message };
    firstAccess.mockReturnValue(throwError(() => error));
    await typeEmail('user1@example.com');
    await submit();

    expect(el.querySelector('[role="alert"]')?.textContent).toContain(message);
    expect(open).not.toHaveBeenCalled();
  });

  it('desabilita o botão enquanto envia', async () => {
    const pending = new Subject<never>();
    firstAccess.mockReturnValue(pending);
    await typeEmail('user1@example.com');
    await submit();

    const button = el.querySelector<HTMLButtonElement>('button[type="submit"]');
    expect(button?.disabled).toBe(true);
    expect(el.querySelector('mat-progress-spinner')).not.toBeNull();
    await submit();
    expect(firstAccess).toHaveBeenCalledTimes(1);
  });
});
