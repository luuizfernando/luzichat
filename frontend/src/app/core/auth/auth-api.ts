import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';

import type { AuthUser, FirstAccessResult } from './auth.models';
import { toApiError } from './auth.models';

@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/auth';

  session(): Observable<AuthUser> {
    return this.handle(this.http.get<AuthUser>(`${this.base}/session`));
  }

  firstAccess(email: string): Observable<FirstAccessResult> {
    return this.handle(this.http.post<FirstAccessResult>(`${this.base}/first-access`, { email }));
  }

  changePassword(email: string, temporaryPassword: string, newPassword: string): Observable<void> {
    return this.handle(
      this.http.post<void>(`${this.base}/password`, { email, temporaryPassword, newPassword }),
    );
  }

  login(email: string, password: string): Observable<AuthUser> {
    return this.handle(this.http.post<AuthUser>(`${this.base}/login`, { email, password }));
  }

  logout(): Observable<void> {
    return this.handle(this.http.post<void>(`${this.base}/logout`, {}));
  }

  private handle<T>(request: Observable<T>): Observable<T> {
    return request.pipe(catchError((error: unknown) => throwError(() => toApiError(error))));
  }
}
