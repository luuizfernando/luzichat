import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AuthApi } from '../../core/auth/auth-api';
import type { ApiError } from '../../core/auth/auth.models';
import { ChangePasswordPage } from './change-password-page';

describe('ChangePasswordPage', () => {
  const changePassword = vi.fn();
  const openSnack = vi.fn();
  let fixture: ComponentFixture<ChangePasswordPage>;
  let el: HTMLElement;
  let navigate: ReturnType<typeof vi.spyOn>;

  async function create(state: unknown): Promise<void> {
    history.replaceState(state, '');
    changePassword.mockReset();
    openSnack.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthApi, useValue: { changePassword } },
        { provide: MatSnackBar, useValue: { open: openSnack } },
      ],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(ChangePasswordPage);
    el = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  async function fill(temporary: string, password: string, confirm: string): Promise<void> {
    const inputs = el.querySelectorAll<HTMLInputElement>('input');
    [temporary, password, confirm].forEach((value, i) => {
      inputs[i].value = value;
      inputs[i].dispatchEvent(new Event('input'));
    });
    await fixture.whenStable();
  }

  async function submit(): Promise<void> {
    el.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    await fixture.whenStable();
  }

  afterEach(() => history.replaceState(null, ''));

  it('sem e-mail no estado de navegação volta para /primeiro-acesso', async () => {
    await create(null);
    expect(navigate).toHaveBeenCalledWith(['/primeiro-acesso'], { replaceUrl: true });
  });

  it('mostra o e-mail e os três campos', async () => {
    await create({ email: 'user1@example.com' });
    expect(el.textContent).toContain('user1@example.com');
    const labels = Array.from(el.querySelectorAll('mat-label')).map((l) => l.textContent?.trim());
    expect(labels).toEqual(['Senha temporária', 'Nova senha', 'Confirmar nova senha']);
  });

  it('valida mínimo de 8 caracteres e confirmação igual', async () => {
    await create({ email: 'user1@example.com' });
    await fill('Temp23456789', 'curta', 'outra');
    await submit();

    expect(el.textContent).toContain('A senha deve ter pelo menos 8 caracteres');
    expect(el.textContent).toContain('As senhas não coincidem');
    expect(changePassword).not.toHaveBeenCalled();
  });

  it('vazio pede a senha temporária', async () => {
    await create({ email: 'user1@example.com' });
    await submit();
    expect(el.textContent).toContain('Informe a senha temporária');
  });

  it('alterna mostrar/ocultar de cada campo', async () => {
    await create({ email: 'user1@example.com' });
    const toggles = el.querySelectorAll<HTMLButtonElement>('button[aria-label]');
    const inputs = el.querySelectorAll<HTMLInputElement>('input');
    expect(inputs[1].type).toBe('password');

    toggles[1].click();
    await fixture.whenStable();

    expect(inputs[1].type).toBe('text');
    expect(toggles[1].getAttribute('aria-label')).toBe('Ocultar senha');
    expect(inputs[0].type).toBe('password');
  });

  it('em sucesso vai ao login com o e-mail e avisa', async () => {
    await create({ email: 'user1@example.com' });
    changePassword.mockReturnValue(of(undefined));
    await fill('Temp23456789', 'nova-senha-1', 'nova-senha-1');
    await submit();

    expect(changePassword).toHaveBeenCalledWith('user1@example.com', 'Temp23456789', 'nova-senha-1');
    expect(openSnack).toHaveBeenCalledWith(
      'Senha criada. Entre com sua nova senha.',
      undefined,
      expect.anything(),
    );
    expect(navigate).toHaveBeenCalledWith(['/login'], {
      state: { email: 'user1@example.com' },
      replaceUrl: true,
    });
  });

  it.each([
    ['INVALID_TEMPORARY_PASSWORD', 'Senha temporária inválida'],
    ['ACCOUNT_LOCKED', 'Muitas tentativas. Tente novamente em alguns minutos.'],
  ] as const)('mostra o erro %s', async (code, message) => {
    await create({ email: 'user1@example.com' });
    const error: ApiError = { code, message };
    changePassword.mockReturnValue(throwError(() => error));
    await fill('errada', 'nova-senha-1', 'nova-senha-1');
    await submit();

    expect(el.querySelector('[role="alert"]')?.textContent).toContain(message);
  });
});
