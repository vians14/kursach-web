import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionStore } from '../services/session.store';

/**
 * Защита закрытой части: без валидной сессии — редирект на /auth/login
 * с сохранением адреса, куда пользователь шёл (returnUrl).
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const session = inject(SessionStore);
  const router = inject(Router);

  if (session.isAuthenticated()) return true;

  return router.createUrlTree(['/auth/login'], {
    queryParams: { returnUrl: state.url },
  });
};

/**
 * Обратный guard: авторизованному пользователю нечего делать на /auth/*.
 * Используется и на публичной странице входа, и на регистрации.
 */
export const guestGuard: CanActivateFn = () => {
  const session = inject(SessionStore);
  const router = inject(Router);

  if (!session.isAuthenticated()) return true;
  return router.createUrlTree(['/app/dashboard']);
};

/**
 * Защита админ-панели: нужен не только вход, но и роль администратора.
 * Роль проверяем по данным сессии; окончательную проверку всё равно делает
 * сервер на каждом запросе к /api/admin.
 */
export const adminGuard: CanActivateFn = () => {
  const session = inject(SessionStore);
  const router = inject(Router);

  if (!session.isAuthenticated()) {
    return router.createUrlTree(['/auth/login'], {
      queryParams: { returnUrl: '/app/admin' },
    });
  }

  if (session.user()?.role !== 'admin') {
    return router.createUrlTree(['/app/dashboard']);
  }

  return true;
};