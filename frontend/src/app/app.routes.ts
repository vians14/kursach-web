import { Routes } from '@angular/router';

/**
 * Корневая маршрутизация.
 * Приложение разбито на 3 глобальных модуля (требование курсовой):
 *   1. public  — открытая часть, доступна без авторизации;
 *   2. auth    — регистрация и вход;
 *   3. cabinet — закрытая часть, защищена authGuard.
 * Каждый модуль — отдельный лениво загружаемый кусок (loadChildren),
 * со своим собственным файлом маршрутов.
 */
export const routes: Routes = [
  {
    path: '',
    loadChildren: () =>
      import('./modules/public/public.routes').then((m) => m.PUBLIC_ROUTES),
  },
  {
    path: 'auth',
    loadChildren: () => import('./modules/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    path: 'app',
    loadChildren: () =>
      import('./modules/cabinet/cabinet.routes').then((m) => m.CABINET_ROUTES),
  },
  // Неизвестный адрес — на публичную главную
  { path: '**', redirectTo: '' },
];