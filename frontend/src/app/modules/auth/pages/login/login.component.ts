import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { httpErrorMessage } from '../../../../core/utils/http.util';

/** Вход в систему. Форма на Reactive Forms с валидацией. */
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <h1 class="auth-card__title">Вход</h1>
    <p class="auth-card__sub">Рады видеть вас снова</p>

    @if (error()) {
      <div class="alert alert--error">{{ error() }}</div>
    }

    <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <label class="field">
        <span class="field__label">E-mail</span>
        <input
          type="email"
          formControlName="email"
          autocomplete="email"
          placeholder="you@example.com"
          [class.is-invalid]="isInvalid('email')"
        />
        @if (isInvalid('email')) {
          <span class="field__error">Введите корректный e-mail</span>
        }
      </label>

      <label class="field">
        <span class="field__label">Пароль</span>
        <input
          type="password"
          formControlName="password"
          autocomplete="current-password"
          placeholder="Минимум 6 символов"
          [class.is-invalid]="isInvalid('password')"
        />
        @if (isInvalid('password')) {
          <span class="field__error">Пароль должен быть не короче 6 символов</span>
        }
      </label>

      <button class="btn btn--primary btn--block" type="submit" [disabled]="loading()">
        {{ loading() ? 'Проверяем…' : 'Войти' }}
      </button>
    </form>

    <p class="auth-card__switch">
      Нет аккаунта? <a routerLink="/auth/register">Зарегистрироваться</a>
    </p>
  `,
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(false);
  protected readonly error = signal('');

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  protected isInvalid(control: 'email' | 'password'): boolean {
    const c = this.form.controls[control];
    return c.invalid && (c.dirty || c.touched);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set('');

    this.auth.login(this.form.getRawValue()).subscribe({
      next: (res) => {
        this.toast.success(`Добро пожаловать, ${res.user.name}!`);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        void this.router.navigateByUrl(returnUrl || '/app/dashboard');
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(httpErrorMessage(err, 'Не удалось войти'));
      },
    });
  }
}