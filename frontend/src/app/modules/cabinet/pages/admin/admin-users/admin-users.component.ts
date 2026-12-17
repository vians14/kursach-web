import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../../../../core/services/admin.service';
import { SessionStore } from '../../../../../core/services/session.store';
import { ToastService } from '../../../../../core/services/toast.service';
import { httpErrorMessage } from '../../../../../core/utils/http.util';
import type { AdminStats, AdminUser, UserRole } from '../../../../../core/models/user.model';
import { ConfirmDialogComponent } from '../../../../../shared/components/confirm-dialog.component';

/**
 * Панель администратора: пользователи системы и сводка.
 * Позволяет создать пользователя, выдать/снять права и удалить аккаунт.
 */
@Component({
  selector: 'app-admin-users',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, ConfirmDialogComponent],
  template: `
    <div class="page-head">
      <div>
        <h1>Панель управления</h1>
        <p class="page-head__lead">Пользователи сервиса и общая сводка</p>
      </div>
    </div>

    <nav class="admin-tabs">
      <a routerLink="/app/admin/users" class="is-active">Пользователи</a>
      <a routerLink="/app/admin/categories">Категории</a>
    </nav>

    @if (stats(); as s) {
      <section class="stats">
        <div class="stat">
          <span class="stat__value">{{ s.users }}</span>
          <span class="stat__label">Пользователей</span>
          <span class="stat__hint">из них админов: {{ s.admins }}</span>
        </div>
        <div class="stat">
          <span class="stat__value">{{ s.medicines }}</span>
          <span class="stat__label">Лекарств</span>
          <span class="stat__hint">во всех аптечках</span>
        </div>
        <div class="stat stat--red">
          <span class="stat__value">{{ s.expired }}</span>
          <span class="stat__label">Просрочено</span>
          <span class="stat__hint">у всех пользователей</span>
        </div>
        <div class="stat stat--amber">
          <span class="stat__value">{{ s.expiringSoon }}</span>
          <span class="stat__label">Истекает</span>
          <span class="stat__hint">в течение 30 дней</span>
        </div>
        <div class="stat">
          <span class="stat__value">{{ s.intakes }}</span>
          <span class="stat__label">Записей приёма</span>
        </div>
      </section>
    }

    <section class="panel">
      <header class="panel__head">
        <h2>Пользователи</h2>
        <span class="small">Всего: {{ users().length }}</span>
      </header>

      <div class="toolbar">
        <label class="field">
          <span class="field__label">Поиск</span>
          <input
            type="search"
            placeholder="Имя или почта"
            [value]="search()"
            (input)="onSearch($event)"
          />
        </label>
        <button class="btn btn--primary" type="button" (click)="toggleForm()">
          {{ formOpen() ? 'Скрыть форму' : '+ Новый пользователь' }}
        </button>
      </div>

      @if (formOpen()) {
        <form class="form-card form-card--compact" [formGroup]="form" (ngSubmit)="createUser()" novalidate>
          <h3 class="form-card__title">Новый пользователь</h3>
          @if (error()) {
            <div class="alert alert--error">{{ error() }}</div>
          }
          <div class="form-row">
            <label class="field">
              <span class="field__label">Имя</span>
              <input type="text" formControlName="name" placeholder="Имя" />
            </label>
            <label class="field">
              <span class="field__label">Почта</span>
              <input type="email" formControlName="email" placeholder="user@mail.ru" />
            </label>
            <label class="field">
              <span class="field__label">Пароль</span>
              <input type="text" formControlName="password" placeholder="Минимум 6 символов" />
            </label>
            <label class="field">
              <span class="field__label">Роль</span>
              <select formControlName="role">
                <option value="user">Пользователь</option>
                <option value="admin">Администратор</option>
              </select>
            </label>
            <button class="btn btn--primary" type="submit" [disabled]="saving()">
              {{ saving() ? 'Создаём…' : 'Создать' }}
            </button>
          </div>
        </form>
      }

      @if (loading()) {
        <p class="empty">Загружаем пользователей…</p>
      } @else if (users().length === 0) {
        <p class="empty">Пользователи не найдены.</p>
      } @else {
        <div class="table-wrap"><table class="table">
          <thead>
            <tr>
              <th>Пользователь</th>
              <th>Роль</th>
              <th class="table__num">Лекарств</th>
              <th class="table__num">Приёмов</th>
              <th>Регистрация</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (u of users(); track u.id) {
              <tr>
                <td>
                  <strong>{{ u.name }}</strong>
                  <span class="small" style="display: block">{{ u.email }}</span>
                </td>
                <td>
                  <span
                    class="pill"
                    [class]="u.role === 'admin' ? 'pill pill--admin' : 'pill pill--neutral'"
                  >
                    {{ u.role === 'admin' ? 'админ' : 'польз.' }}
                  </span>
                </td>
                <td class="table__num">{{ u.medicinesCount }}</td>
                <td class="table__num">{{ u.intakesCount }}</td>
                <td class="small">{{ u.createdAt | date: 'dd.MM.yy' }}</td>
                <td class="table__actions">
                  @if (u.id === currentUserId()) {
                    <span class="small">это вы</span>
                  } @else {
                    <button class="btn btn--sm btn--ghost" type="button" (click)="toggleRole(u)">
                      {{ u.role === 'admin' ? 'Снять' : 'Админ' }}
                    </button>
                    <button class="btn btn--sm btn--danger-ghost" type="button" (click)="askRemove(u)">
                      Удалить
                    </button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table></div>
      }
    </section>

    <app-confirm-dialog
      [open]="pendingDelete() !== null"
      title="Удалить пользователя?"
      [message]="
        pendingDelete()
          ? 'Аккаунт «' +
            pendingDelete()!.email +
            '», его аптечка и история приёма будут удалены безвозвратно.'
          : ''
      "
      confirmLabel="Удалить"
      (confirm)="confirmRemove()"
      (cancel)="pendingDelete.set(null)"
    />
  `,
})
export class AdminUsersComponent {
  private readonly admin = inject(AdminService);
  private readonly session = inject(SessionStore);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly users = signal<AdminUser[]>([]);
  protected readonly stats = signal<AdminStats | null>(null);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly formOpen = signal(false);
  protected readonly search = signal('');
  protected readonly error = signal('');
  protected readonly pendingDelete = signal<AdminUser | null>(null);

  protected readonly currentUserId = computed(() => this.session.user()?.id ?? 0);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    role: ['user' as UserRole],
  });

  constructor() {
    this.refresh();
    this.admin.stats().subscribe((s) => this.stats.set(s));
  }

  private refresh(): void {
    this.loading.set(true);
    this.admin.listUsers(this.search()).subscribe({
      next: (items) => {
        this.users.set(items);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.error(httpErrorMessage(err, 'Не удалось загрузить пользователей'));
      },
    });
  }

  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
    this.refresh();
  }

  protected toggleForm(): void {
    this.formOpen.update((v) => !v);
    this.error.set('');
  }

  protected createUser(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set('');

    this.admin.createUser(this.form.getRawValue()).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success('Пользователь создан');
        this.form.reset({ name: '', email: '', password: '', role: 'user' });
        this.formOpen.set(false);
        this.refresh();
        this.admin.stats().subscribe((s) => this.stats.set(s));
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(httpErrorMessage(err, 'Не удалось создать пользователя'));
      },
    });
  }

  protected toggleRole(user: AdminUser): void {
    const nextRole: UserRole = user.role === 'admin' ? 'user' : 'admin';

    this.admin.updateRole(user.id, nextRole).subscribe({
      next: () => {
        this.toast.success(
          nextRole === 'admin' ? 'Права администратора выданы' : 'Права администратора сняты'
        );
        this.refresh();
        this.admin.stats().subscribe((s) => this.stats.set(s));
      },
      error: (err) => this.toast.error(httpErrorMessage(err, 'Не удалось изменить роль')),
    });
  }

  protected askRemove(user: AdminUser): void {
    this.pendingDelete.set(user);
  }

  protected confirmRemove(): void {
    const user = this.pendingDelete();
    if (!user) return;

    this.admin.removeUser(user.id).subscribe({
      next: () => {
        this.pendingDelete.set(null);
        this.toast.success('Пользователь удалён');
        this.refresh();
        this.admin.stats().subscribe((s) => this.stats.set(s));
      },
      error: (err) => {
        this.pendingDelete.set(null);
        this.toast.error(httpErrorMessage(err, 'Не удалось удалить пользователя'));
      },
    });
  }
}