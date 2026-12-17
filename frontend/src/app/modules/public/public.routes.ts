import { Routes } from '@angular/router';
import { PublicLayoutComponent } from './public-layout.component';

/**
 * МОДУЛЬ 1 — открытая часть системы.
 * Доступна без авторизации: любой посетитель по IP-адресу сервера.
 * Собственный роутинг внутри модуля (требование: роутинг в каждом модуле).
 */
export const PUBLIC_ROUTES: Routes = [
  {
    path: '',
    component: PublicLayoutComponent,
    children: [
      {
        path: '',
        title: 'Домашняя аптечка — учёт лекарств и сроков годности',
        loadComponent: () =>
          import('./pages/landing/landing.component').then((m) => m.LandingComponent),
      },
      {
        path: 'about',
        title: 'Как это работает — Домашняя аптечка',
        loadComponent: () =>
          import('./pages/about/about.component').then((m) => m.AboutComponent),
      },
      // ВНИМАНИЕ: catch-all '**' здесь НЕ ставим — он перехватил бы /auth и /app,
      // потому что этот модуль смонтирован на пустом пути. Общий fallback — в app.routes.ts.
    ],
  },
];