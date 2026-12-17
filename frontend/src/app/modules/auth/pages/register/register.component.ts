import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { httpErrorMessage } from '../../../../core/utils/http.util';

/** Валидатор «пароль и подтверждение совпадают» на уровне группы */
function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirm = group.get('confirm')?.value;
  return password === confirm ? null : { mismatch: true };
}

/** Регистрация нового пользователя */
@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <h1 class="auth-card__title">Регистрация</h1>
    <p class="auth-card__sub">Создайте личную аптечку</p>

    @if (error()) {
      <div class="alert alert--error">{{ error() }}</div>
    }

    <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <label class="field">
        <span class="field__label">Имя</span>
        <input
          type="text"
          formControlName="name"
          autocomplete="name"
          placeholder="Как к вам обращаться"
          [class.is-invalid]="isInvalid('name')"
        />
        @if (isInvalid('name')) {
          <span class="field__error">Минимум 2 символа</span>
        }
      </label>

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
          autocomplete="new-password"
          placeholder="Минимум 6 символов"
          [class.is-invalid]="isInvalid('password')"
        />
        @if (isInvalid('password')) {
          <span class="field__error">Пароль должен быть не короче 6 символов</span>
        }
      </label>

      <label class="field">
        <span class="field__label">Повторите пароль</span>
        <input
          type="password"
          formControlName="confirm"
          autocomplete="new-password"
          placeholder="Ещё раз"
          [class.is-invalid]="isInvalid('confirm')"
        />
        @if (form.errors?.['mismatch'] && form.controls.confirm.touched) {
          <span class="field__error">Пароли не совпадают</span>
        }
      </label>

      <button class="btn btn--primary btn--block" type="submit" [disabled]="loading()">
        {{ loading() ? 'Создаём…' : 'Создать аккаунт' }}
      </button>
    </form>

    <p class="auth-card__switch">
      Уже есть аккаунт? <a routerLink="/auth/login">Войти</a>
    </p>
  `,
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(false);
  protected readonly error = signal('');

  protected readonly form = this.fb.nonNullable.group(
    {
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirm: ['', [Validators.required]],
    },
    { validators: passwordsMatch }
  );

  protected isInvalid(control: 'name' | 'email' | 'password' | 'confirm'): boolean {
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

    const { name, email, password } = this.form.getRawValue();

    this.auth.register({ name, email, password }).subscribe({
      next: (res) => {
        this.toast.success(`Аккаунт создан. Здравствуйте, ${res.user.name}!`);
        void this.router.navigate(['/app/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(httpErrorMessage(err, 'Не удалось зарегистрироваться'));
      },
    });
  }
}