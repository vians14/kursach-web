import { Component, computed, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { MedicineService } from '../../core/services/medicine.service';
import { DEFAULT_FILTERS } from '../../core/models/medicine.model';

/**
 * Layout закрытой части: навигация кабинета и блок управления для админа.
 */
@Component({
  selector: 'app-cabinet-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="cabinet">
      <aside class="sidebar">
        <a class="brand" routerLink="/app/dashboard">
          <span class="brand__mark">✚</span>
          <span class="brand__text">Аптечка</span>
        </a>

        <nav class="sidebar__nav">
          <a routerLink="/app/dashboard" routerLinkActive="is-active">
            <span class="nav-icon">▦</span> Обзор
          </a>
          <a
            routerLink="/app/medicines"
            routerLinkActive="is-active"
            [routerLinkActiveOptions]="{ exact: false }"
          >
            <span class="nav-icon">💊</span> Лекарства
          </a>
          <a routerLink="/app/history" routerLinkActive="is-active">
            <span class="nav-icon">📝</span> История приёма
          </a>
          <a routerLink="/app/shopping" routerLinkActive="is-active">
            <span class="nav-icon">🛒</span> Список в аптеку
          </a>
          <a routerLink="/app/profile" routerLinkActive="is-active">
            <span class="nav-icon">👤</span> Профиль
          </a>

          @if (isAdmin()) {
            <span class="sidebar__group">Управление</span>
            <a routerLink="/app/admin/users" routerLinkActive="is-active">
              <span class="nav-icon">👥</span> Пользователи
            </a>
            <a routerLink="/app/admin/categories" routerLinkActive="is-active">
              <span class="nav-icon">🏷</span> Категории
            </a>
          }
        </nav>

        <div class="sidebar__footer">
          <a class="btn btn--ghost btn--block" routerLink="/">← На сайт</a>
          <button class="btn btn--ghost btn--block" type="button" (click)="logout()">Выйти</button>
        </div>
      </aside>

      <div class="cabinet__body">
        <header class="topbar">
          <span class="topbar__user">
            @if (user(); as u) {
              Привет, <strong>{{ u.name }}</strong>
              @if (u.role === 'admin') {
                <span class="pill pill--admin" style="margin-left: 8px">администратор</span>
              }
            }
          </span>
          <button class="btn btn--primary" type="button" routerLink="/app/medicines/new">
            + Добавить лекарство
          </button>
        </header>

        <main class="cabinet__main">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class CabinetLayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly medicineService = inject(MedicineService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  protected readonly user = this.auth.user;
  protected readonly isAdmin = computed(() => this.auth.user()?.role === 'admin');

  constructor() {
    // Лекарства перезагружаем при каждой смене маршрута: пользователь мог
    // изменить срок или время напоминания — расписание должно быть свежим.
    this.refreshReminders();
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(() => this.refreshReminders());
  }

  private refreshReminders(): void {
    this.medicineService.list(DEFAULT_FILTERS).subscribe({
      next: (items) => this.notifications.start(items),
    });
  }

  protected logout(): void {
    this.notifications.stop();
    this.auth.logout();
  }
}