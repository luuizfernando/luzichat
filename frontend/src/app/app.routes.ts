import type { Routes } from '@angular/router';

import { authGuard, guestGuard } from './core/auth/auth.guards';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Entrar · Luzichat',
    loadComponent: () => import('./features/login/login-page').then((m) => m.LoginPage),
  },
  {
    path: 'primeiro-acesso',
    canActivate: [guestGuard],
    title: 'Primeiro acesso · Luzichat',
    loadComponent: () =>
      import('./features/first-access/first-access-page').then((m) => m.FirstAccessPage),
  },
  {
    path: 'alterar-senha',
    canActivate: [guestGuard],
    title: 'Crie sua senha · Luzichat',
    loadComponent: () =>
      import('./features/change-password/change-password-page').then((m) => m.ChangePasswordPage),
  },
  {
    path: '',
    pathMatch: 'full',
    canActivate: [authGuard],
    title: 'Luzichat',
    loadComponent: () => import('./features/home/home-page').then((m) => m.HomePage),
  },
  { path: '**', redirectTo: '' },
];
