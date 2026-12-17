import { Routes } from '@angular/router';
import { guestGuard } from '../../core/guards/auth.guard';
import { AuthLayoutComponent } from './auth-layout.component';

/**
 * МОДУЛЬ 2 — авторизация и регистрация.
 * Собственный роутинг + guestGuard: авторизованного пользователя
 * отсюда автоматически уводит в кабинет.
 */
export const AUTH_ROUTES: Routes = [
  {
    path: '',
    component: AuthLayoutComponent,
    canActivate: [guestGuard],
    children: [
      { path: '', redirectTo: 'login', pathMatch: 'full' },
      {
        path: 'login',
        title: 'Вход — Домашняя аптечка',
        loadComponent: () =>
          import('./pages/login/login.component').then((m) => m.LoginComponent),
      },
      {
        path: 'register',
        title: 'Регистрация — Домашняя аптечка',
        loadComponent: () =>
          import('./pages/register/register.component').then((m) => m.RegisterComponent),
      },
    ],
  },
];