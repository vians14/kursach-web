import { Injectable, computed, signal } from '@angular/core';
import type { User } from '../models/user.model';

const TOKEN_KEY = 'medkit_token';
const USER_KEY = 'medkit_user';

function readUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

/**
 * Хранилище сессии: JWT-токен и данные пользователя.
 * Отдельный сервис без HttpClient, чтобы interceptor мог его безопасно
 * использовать (нет циклической зависимости AuthService ↔ HttpClient).
 */
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly _token = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  private readonly _user = signal<User | null>(readUser());

  readonly token = this._token.asReadonly();
  readonly user = this._user.asReadonly();

  /** Пользователь считается авторизованным, пока есть токен */
  readonly isAuthenticated = computed(() => !!this._token());

  save(token: string, user: User): void {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this._token.set(token);
    this._user.set(user);
  }

  setUser(user: User): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this._user.set(user);
  }

  clear(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this._token.set(null);
    this._user.set(null);
  }
}