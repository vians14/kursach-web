import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { SessionStore } from './session.store';
import type { AuthResponse, LoginPayload, RegisterPayload, User } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly session = inject(SessionStore);

  readonly user = this.session.user;
  readonly isAuthenticated = this.session.isAuthenticated;

  /** Вход: backend возвращает токен и пользователя, сохраняем сессию */
  login(payload: LoginPayload): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>('/api/auth/login', payload)
      .pipe(tap((res) => this.session.save(res.token, res.user)));
  }

  /** Регистрация: сразу авторизуем нового пользователя */
  register(payload: RegisterPayload): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>('/api/auth/register', payload)
      .pipe(tap((res) => this.session.save(res.token, res.user)));
  }

  /** Обновление имени в профиле */
  updateProfile(name: string): Observable<{ user: User }> {
    return this.http
      .put<{ user: User }>('/api/auth/profile', { name })
      .pipe(tap((res) => this.session.setUser(res.user)));
  }

  logout(): void {
    this.session.clear();
    void this.router.navigate(['/auth/login']);
  }
}