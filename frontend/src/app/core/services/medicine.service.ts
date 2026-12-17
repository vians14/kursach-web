import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import type {
  Medicine,
  MedicineFilters,
  MedicinePayload,
} from '../models/medicine.model';

/**
 * Все запросы к /api/medicines собраны здесь.
 * Компоненты НЕ используют HttpClient напрямую — только этот сервис
 * (требование курсовой: запрос к БД — только из сервиса).
 */
@Injectable({ providedIn: 'root' })
export class MedicineService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/medicines';

  /** Получить список с фильтрацией и сортировкой */
  list(filters: MedicineFilters): Observable<Medicine[]> {
    let params = new HttpParams();
    if (filters.search.trim()) params = params.set('search', filters.search.trim());
    if (filters.category) params = params.set('category', filters.category);
    if (filters.status) params = params.set('status', filters.status);
    if (filters.sort) params = params.set('sort', filters.sort);
    return this.http.get<Medicine[]>(this.base, { params });
  }

  getById(id: number): Observable<Medicine> {
    return this.http.get<Medicine>(`${this.base}/${id}`);
  }

  create(payload: MedicinePayload): Observable<Medicine> {
    return this.http.post<Medicine>(this.base, payload);
  }

  update(id: number, payload: MedicinePayload): Observable<Medicine> {
    return this.http.put<Medicine>(`${this.base}/${id}`, payload);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}