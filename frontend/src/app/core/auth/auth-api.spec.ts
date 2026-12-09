import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import type { AuthUser } from './auth.models';
import { AuthApi } from './auth-api';

const USER: AuthUser = {
  id: 1,
  email: 'user1@example.com',
  displayName: 'User1',
  handle: '@user1',
  initials: 'US',
};

describe('AuthApi', () => {
  let api: AuthApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(AuthApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('GET /api/auth/session devolve o usuário', async () => {
    const result = firstValueFrom(api.session());
    http.expectOne({ method: 'GET', url: '/api/auth/session' }).flush(USER);
    expect(await result).toEqual(USER);
  });

  it('POST /api/auth/first-access envia o e-mail', async () => {
    const result = firstValueFrom(api.firstAccess('user1@example.com'));
    const req = http.expectOne({ method: 'POST', url: '/api/auth/first-access' });
    expect(req.request.body).toEqual({ email: 'user1@example.com' });
    req.flush({ email: 'user1@example.com', temporaryPassword: 'Abc123Def456' });
    expect(await result).toEqual({ email: 'user1@example.com', temporaryPassword: 'Abc123Def456' });
  });

  it('POST /api/auth/password envia e-mail, senha temporária e nova senha', async () => {
    const result = firstValueFrom(api.changePassword('user1@example.com', 'temp', 'nova-senha'), {
      defaultValue: undefined,
    });
    const req = http.expectOne({ method: 'POST', url: '/api/auth/password' });
    expect(req.request.body).toEqual({
      email: 'user1@example.com',
      temporaryPassword: 'temp',
      newPassword: 'nova-senha',
    });
    req.flush(null, { status: 204, statusText: 'No Content' });
    await result;
  });

  it('POST /api/auth/login envia credenciais e devolve o usuário', async () => {
    const result = firstValueFrom(api.login('user1@example.com', 'segredo123'));
    const req = http.expectOne({ method: 'POST', url: '/api/auth/login' });
    expect(req.request.body).toEqual({ email: 'user1@example.com', password: 'segredo123' });
    req.flush(USER);
    expect(await result).toEqual(USER);
  });

  it('POST /api/auth/logout', async () => {
    const result = firstValueFrom(api.logout(), { defaultValue: undefined });
    http.expectOne({ method: 'POST', url: '/api/auth/logout' }).flush(null, {
      status: 204,
      statusText: 'No Content',
    });
    await result;
  });

  it('converte erro da API em ApiError com a mensagem da UI', async () => {
    const result = firstValueFrom(api.login('user1@example.com', 'errada'));
    http
      .expectOne('/api/auth/login')
      .flush(
        { code: 'INVALID_CREDENTIALS', message: 'x' },
        { status: 401, statusText: 'Unauthorized' },
      );
    await expect(result).rejects.toEqual({
      code: 'INVALID_CREDENTIALS',
      message: 'E-mail ou senha inválidos',
    });
  });

  it('converte erro de rede ou 5xx em UNKNOWN', async () => {
    const result = firstValueFrom(api.firstAccess('user1@example.com'));
    http
      .expectOne('/api/auth/first-access')
      .flush('boom', { status: 502, statusText: 'Bad Gateway' });
    await expect(result).rejects.toEqual({
      code: 'UNKNOWN',
      message: 'Não foi possível concluir agora. Tente novamente.',
    });
  });
});
