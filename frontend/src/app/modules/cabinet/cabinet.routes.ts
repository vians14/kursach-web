import { Routes } from '@angular/router';
import { adminGuard, authGuard } from '../../core/guards/auth.guard';
import { CabinetLayoutComponent } from './cabinet-layout.component';

/**
 * МОДУЛЬ 3 — закрытая часть (личный кабинет).
 * Все маршруты защищены authGuard: без входа попадёт только на /auth/login.
 * Раздел /app/admin дополнительно закрыт adminGuard — только для администратора.
 */
export const CABINET_ROUTES: Routes = [
  {
    path: '',
    component: CabinetLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        title: 'Обзор — Домашняя аптечка',
        loadComponent: () =>
          import('./pages/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'medicines',
        title: 'Каталог лекарств — Домашняя аптечка',
        loadComponent: () =>
          import('./pages/medicines/medicines.component').then((m) => m.MedicinesComponent),
      },
      {
        path: 'medicines/new',
        title: 'Новое лекарство — Домашняя аптечка',
        loadComponent: () =>
          import('./pages/medicine-form/medicine-form.component').then(
            (m) => m.MedicineFormComponent
          ),
      },
      {
        path: 'medicines/:id/edit',
        title: 'Редактирование — Домашняя аптечка',
        loadComponent: () =>
          import('./pages/medicine-form/medicine-form.component').then(
            (m) => m.MedicineFormComponent
          ),
      },
      {
        path: 'history',
        title: 'История приёма — Домашняя аптечка',
        loadComponent: () =>
          import('./pages/history/history.component').then((m) => m.HistoryComponent),
      },
      {
        path: 'shopping',
        title: 'Список для аптеки — Домашняя аптечка',
        loadComponent: () =>
          import('./pages/shopping/shopping.component').then((m) => m.ShoppingComponent),
      },
      {
        path: 'profile',
        title: 'Профиль — Домашняя аптечка',
        loadComponent: () =>
          import('./pages/profile/profile.component').then((m) => m.ProfileComponent),
      },
      {
        path: 'admin',
        canActivate: [adminGuard],
        children: [
          { path: '', redirectTo: 'users', pathMatch: 'full' },
          {
            path: 'users',
            title: 'Пользователи — Панель управления',
            loadComponent: () =>
              import('./pages/admin/admin-users/admin-users.component').then(
                (m) => m.AdminUsersComponent
              ),
          },
          {
            path: 'categories',
            title: 'Категории — Панель управления',
            loadComponent: () =>
              import('./pages/admin/admin-categories/admin-categories.component').then(
                (m) => m.AdminCategoriesComponent
              ),
          },
        ],
      },
      { path: '**', redirectTo: 'dashboard' },
    ],
  },
];