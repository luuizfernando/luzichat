import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { SessionStore } from './session.store';
import { unauthorizedInterceptor } from './unauthorized.interceptor';

describe('unauthorizedInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let store: SessionStore;
  let navigate: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([unauthorizedInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    store = TestBed.inject(SessionStore);
    store.setUser({ id: 1, email: 'u@example.com', displayName: 'U', handle: '@u', initials: 'U' });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  afterEach(() => backend.verify());

  async function respond401(url: string): Promise<void> {
    const request = firstValueFrom(http.get(url)).catch(() => undefined);
    backend.expectOne(url).flush(null, { status: 401, statusText: 'Unauthorized' });
    await request;
  }

  it('401 de rota protegida limpa a sessão e vai para /login', async () => {
    await respond401('/api/canais');
    expect(store.isAuthenticated()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login'], { replaceUrl: true });
  });

  it('401 de /api/auth/session não redireciona', async () => {
    await respond401('/api/auth/session');
    expect(store.isAuthenticated()).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('401 de /api/auth/login não redireciona', async () => {
    await respond401('/api/auth/login');
    expect(navigate).not.toHaveBeenCalled();
  });
});
