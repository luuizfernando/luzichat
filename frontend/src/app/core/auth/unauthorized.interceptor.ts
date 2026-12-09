import { HttpErrorResponse } from '@angular/common/http';
import type { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { SessionStore } from './session.store';

const EXPECTED_UNAUTHORIZED_URLS = ['/api/auth/session', '/api/auth/login'];

export const unauthorizedInterceptor: HttpInterceptorFn = (request, next) => {
  const session = inject(SessionStore);
  const router = inject(Router);

  return next(request).pipe(
    catchError((error: unknown) => {
      const isExpected = EXPECTED_UNAUTHORIZED_URLS.some((url) => request.url.endsWith(url));
      if (error instanceof HttpErrorResponse && error.status === 401 && !isExpected) {
        session.clear();
        void router.navigate(['/login'], { replaceUrl: true });
      }
      return throwError(() => error);
    }),
  );
};
