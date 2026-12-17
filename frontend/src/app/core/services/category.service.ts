import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap } from 'rxjs';
import type { Category } from '../models/category.model';

/**
 * Справочник категорий.
 *
 * Кеш хранится в сигнале, поэтому все computed(), которые вызывают nameFor(),
 * автоматически пересчитываются, когда категории догрузились с сервера.
 */
@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly http = inject(HttpClient);
  private readonly _items = signal<Category[]>([]);
  private loadStarted = false;

  readonly items = this._items.asReadonly();

  list(): Observable<Category[]> {
    if (this.loadStarted) {
      return of(this._items());
    }
    this.loadStarted = true;
    return this.http
      .get<Category[]>('/api/categories')
      .pipe(tap((items) => this._items.set(items)));
  }

  /** Принудительно перечитать справочник (после изменений в админке) */
  reload(): void {
    this.http
      .get<Category[]>('/api/categories')
      .subscribe((items) => this._items.set(items));
  }

  /** Русское название по slug; если справочник ещё не загружен — вернёт slug */
  nameFor(slug: string): string {
    return this._items().find((c) => c.slug === slug)?.name ?? slug;
  }

  /** Цвет категории для бейджей */
  colorFor(slug: string): string {
    return this._items().find((c) => c.slug === slug)?.color ?? '#64748b';
  }
}