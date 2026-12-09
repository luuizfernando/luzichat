import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';

import { AuthApi } from '../../core/auth/auth-api';
import type { ApiError, AuthUser } from '../../core/auth/auth.models';
import { SessionStore } from '../../core/auth/session.store';
import { LoginPage } from './login-page';

const USER: AuthUser = {
  id: 1,
  email: 'user1@example.com',
  displayName: 'User1',
  handle: '@user1',
  initials: 'US',
};

describe('LoginPage', () => {
  const login = vi.fn();
  const setUser = vi.fn();
  const openSnack = vi.fn();
  let fixture: ComponentFixture<LoginPage>;
  let el: HTMLElement;
  let navigate: ReturnType<typeof vi.spyOn>;

  async function create(state: unknown = null): Promise<void> {
    history.replaceState(state, '');
    login.mockReset();
    setUser.mockReset();
    openSnack.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthApi, useValue: { login } },
        { provide: SessionStore, useValue: { setUser } },
        { provide: MatSnackBar, useValue: { open: openSnack } },
      ],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(LoginPage);
    el = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  function inputs(): { email: HTMLInputElement; password: HTMLInputElement } {
    const [email, password] = Array.from(el.querySelectorAll<HTMLInputElement>('input'));
    return { email, password };
  }

  async function fill(email: string, password: string): Promise<void> {
    const fields = inputs();
    fields.email.value = email;
    fields.email.dispatchEvent(new Event('input'));
    fields.password.value = password;
    fields.password.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  function submitButton(): HTMLButtonElement {
    const button = el.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (button === null) {
      throw new Error('botão de envio ausente');
    }
    return button;
  }

  async function submit(): Promise<void> {
    submitButton().click();
    await fixture.whenStable();
  }

  afterEach(() => history.replaceState(null, ''));

  it('exibe campos, textos e links do contrato', async () => {
    await create();
    const labels = Array.from(el.querySelectorAll('mat-label')).map((l) => l.textContent?.trim());
    expect(labels).toEqual(['E-mail', 'Senha']);
    expect(inputs().email.placeholder).toBe('voce@email.com');
    expect(inputs().password.type).toBe('password');
    expect(submitButton().textContent).toContain('Entrar');
    expect(el.textContent).toContain('Esqueceu a senha?');
    const firstAccess = el.querySelector<HTMLAnchorElement>('a[href="/primeiro-acesso"]');
    expect(firstAccess?.textContent?.trim()).toBe('Primeiro acesso');
  });

  it('valida campos obrigatórios e formato do e-mail sem chamar a API', async () => {
    await create();
    await submit();
    expect(el.textContent).toContain('Informe seu e-mail');
    expect(el.textContent).toContain('Informe sua senha');

    await fill('nao-e-email', 'x');
    await submit();
    expect(el.textContent).toContain('E-mail inválido');
    expect(login).not.toHaveBeenCalled();
  });

  it('olho alterna a visibilidade da senha com aria', async () => {
    await create();
    const eye = el.querySelector<HTMLButtonElement>('button[aria-label="Mostrar senha"]');
    expect(eye?.getAttribute('aria-pressed')).toBe('false');
    eye?.click();
    await fixture.whenStable();
    expect(inputs().password.type).toBe('text');
    expect(eye?.getAttribute('aria-label')).toBe('Ocultar senha');
    expect(eye?.getAttribute('aria-pressed')).toBe('true');
  });

  it('Enter no campo de senha envia o formulário', async () => {
    await create();
    login.mockReturnValue(of(USER));
    await fill('user1@example.com', 'senha-correta');
    const form = el.querySelector('form');
    form?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(login).toHaveBeenCalledWith('user1@example.com', 'senha-correta');
  });

  it('mostra spinner e bloqueia duplo clique durante o envio', async () => {
    await create();
    const pending = new Subject<AuthUser>();
    login.mockReturnValue(pending);
    await fill('user1@example.com', 'senha-correta');
    await submit();
    expect(submitButton().disabled).toBe(true);
    expect(el.querySelector('mat-progress-spinner')).not.toBeNull();
    submitButton().click();
    expect(login).toHaveBeenCalledTimes(1);
    pending.next(USER);
    pending.complete();
  });

  it('erro da API mostra a mensagem e limpa a senha', async () => {
    await create();
    const error: ApiError = { code: 'INVALID_CREDENTIALS', message: 'E-mail ou senha inválidos' };
    login.mockReturnValue(throwError(() => error));
    await fill('user1@example.com', 'senha-errada');
    await submit();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('E-mail ou senha inválidos');
    expect(inputs().password.value).toBe('');
    expect(inputs().email.value).toBe('user1@example.com');
    expect(submitButton().disabled).toBe(false);
  });

  it('bloqueio por tentativas mostra a mensagem correspondente', async () => {
    await create();
    const error: ApiError = {
      code: 'ACCOUNT_LOCKED',
      message: 'Muitas tentativas. Tente novamente em alguns minutos.',
    };
    login.mockReturnValue(throwError(() => error));
    await fill('user1@example.com', 'qualquer');
    await submit();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Muitas tentativas');
  });

  it('erro desconhecido usa a mensagem genérica', async () => {
    await create();
    login.mockReturnValue(throwError(() => new Error('rede')));
    await fill('user1@example.com', 'qualquer');
    await submit();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain(
      'Não foi possível concluir agora. Tente novamente.',
    );
  });

  it('preenche o e-mail vindo do estado de navegação', async () => {
    await create({ email: 'user1@example.com' });
    expect(inputs().email.value).toBe('user1@example.com');
  });

  it('"Esqueceu a senha?" abre snackbar orientando a falar com o administrador', async () => {
    await create();
    const forgot = Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find(
      (b) => b.textContent?.trim() === 'Esqueceu a senha?',
    );
    forgot?.click();
    expect(openSnack).toHaveBeenCalledWith(
      'Peça ao administrador para liberar um novo primeiro acesso.',
      'OK',
      expect.anything(),
    );
  });

  it('sucesso guarda o usuário e navega para / substituindo o histórico', async () => {
    await create();
    login.mockReturnValue(of(USER));
    await fill('  user1@example.com ', 'senha-correta');
    await submit();
    expect(login).toHaveBeenCalledWith('user1@example.com', 'senha-correta');
    expect(setUser).toHaveBeenCalledWith(USER);
    expect(navigate).toHaveBeenCalledWith(['/'], { replaceUrl: true });
  });
});
