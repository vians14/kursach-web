import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import type { AdminStats, AdminUser, UserRole } from '../models/user.model';

export interface CategoryUsage {
  slug: string;
  name: string;
  color: string;
  usedCount: number;
}

export interface CreateUserPayload {
  email: string;
  name: string;
  password: string;
  role: UserRole;
}

export interface CategoryPayload {
  slug: string;
  name: string;
  color?: string;
}

/**
 * Запросы админ-панели. Доступны только пользователю с ролью admin —
 * сервер вернёт 403 остальным.
 */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/admin';

  stats(): Observable<AdminStats> {
    return this.http.get<AdminStats>(`${this.base}/stats`);
  }

  // ------------------------------ Пользователи -----------------------------

  listUsers(search = ''): Observable<AdminUser[]> {
    let params = new HttpParams();
    if (search.trim()) params = params.set('search', search.trim());
    return this.http.get<AdminUser[]>(`${this.base}/users`, { params });
  }

  createUser(payload: CreateUserPayload): Observable<AdminUser> {
    return this.http.post<AdminUser>(`${this.base}/users`, payload);
  }

  updateRole(id: number, role: UserRole): Observable<AdminUser> {
    return this.http.put<AdminUser>(`${this.base}/users/${id}/role`, { role });
  }

  removeUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/users/${id}`);
  }

  // ------------------------------- Категории --------------------------------

  listCategories(): Observable<CategoryUsage[]> {
    return this.http.get<CategoryUsage[]>(`${this.base}/categories`);
  }

  createCategory(payload: CategoryPayload): Observable<CategoryUsage> {
    return this.http.post<CategoryUsage>(`${this.base}/categories`, payload);
  }

  updateCategory(slug: string, payload: CategoryPayload): Observable<CategoryUsage> {
    return this.http.put<CategoryUsage>(`${this.base}/categories/${slug}`, payload);
  }

  removeCategory(slug: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/categories/${slug}`);
  }
}