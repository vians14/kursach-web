import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../../core/services/auth.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ToastService } from '../../../../core/services/toast.service';
import { httpErrorMessage } from '../../../../core/utils/http.util';

/** Профиль пользователя и настройки уведомлений */
@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule],
  template: `
    <div class="page-head">
      <div>
        <h1>Профиль</h1>
        <p class="page-head__lead">Личные данные и настройки уведомлений</p>
      </div>
    </div>

    <div class="profile-grid">
      <section class="form-card">
        <h2 class="form-card__title">Данные аккаунта</h2>
        @if (error()) {
          <div class="alert alert--error">{{ error() }}</div>
        }

        <form [formGroup]="form" (ngSubmit)="saveName()" novalidate>
          <label class="field">
            <span class="field__label">E-mail</span>
            <input type="email" [value]="email()" disabled />
          </label>

          <label class="field">
            <span class="field__label">Имя</span>
            <input
              type="text"
              formControlName="name"
              [class.is-invalid]="isInvalid()"
            />
            @if (isInvalid()) {
              <span class="field__error">Минимум 2 символа</span>
            }
          </label>

          <button class="btn btn--primary" type="submit" [disabled]="saving()">
            {{ saving() ? 'Сохраняем…' : 'Сохранить имя' }}
          </button>
        </form>
      </section>

      <section class="form-card">
        <h2 class="form-card__title">Напоминания о приёме</h2>
        <p class="muted">
          Включите напоминания — приложение подскажет, когда пора принять лекарство,
          для которого указано время приёма.
        </p>

        <p class="profile-status">
          Статус:
          @switch (notificationState()) {
            @case ('granted') {
              <span class="pill pill--green">включены</span>
            }
            @case ('denied') {
              <span class="pill pill--amber">отключены в браузере</span>
            }
            @case ('unsupported') {
              <span class="pill pill--neutral">не поддерживаются</span>
            }
            @default {
              <span class="pill pill--neutral">не включены</span>
            }
          }
        </p>

        @if (notificationState() === 'default') {
          <button class="btn btn--primary" type="button" (click)="enableNotifications()">
            Включить напоминания
          </button>
        }

        <div class="alert alert--info">
          Напоминания приходят, пока открыта вкладка с приложением.
        </div>
      </section>
    </div>
  `,
})
export class ProfileComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationService);
  private readonly toast = inject(ToastService);

  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly notificationState = this.notifications.permission;

  protected readonly email = () => this.auth.user()?.email ?? '';
  protected readonly form = this.fb.nonNullable.group({
    name: [this.auth.user()?.name ?? '', [Validators.required, Validators.minLength(2)]],
  });

  protected isInvalid(): boolean {
    const c = this.form.controls.name;
    return c.invalid && (c.dirty || c.touched);
  }

  protected saveName(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set('');

    this.auth.updateProfile(this.form.getRawValue().name.trim()).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success('Имя сохранено');
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(httpErrorMessage(err, 'Не удалось сохранить имя'));
      },
    });
  }

  protected async enableNotifications(): Promise<void> {
    const result = await this.notifications.requestPermission();
    if (result === 'granted') this.toast.success('Уведомления включены');
    else if (result === 'denied') this.toast.error('Браузер запретил уведомления');
  }
}