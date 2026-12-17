import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MedicineService } from '../../../../core/services/medicine.service';
import { CategoryService } from '../../../../core/services/category.service';
import { IntakeService } from '../../../../core/services/intake.service';
import { ToastService } from '../../../../core/services/toast.service';
import {
  DEFAULT_FILTERS,
  MEDICINE_FORMS,
  type Medicine,
  type MedicineFilters,
  type MedicineSort,
} from '../../../../core/models/medicine.model';
import type { Category } from '../../../../core/models/category.model';
import { expiryStatus } from '../../../../core/utils/expiry.util';
import { MedicineCardComponent } from '../../../../shared/components/medicine-card.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog.component';

/**
 * Каталог лекарств: поиск, фильтры по категории и статусу, сортировка,
 * удаление и быстрая отметка приёма. Все данные приходят из MedicineService.
 */
@Component({
  selector: 'app-medicines',
  imports: [FormsModule, RouterLink, MedicineCardComponent, ConfirmDialogComponent],
  template: `
    <div class="page-head">
      <div>
        <h1>Лекарства</h1>
        <p class="page-head__lead">
          Найдено {{ medicines().length }} из {{ totalCount() }}
        </p>
      </div>
      <a class="btn btn--primary" routerLink="/app/medicines/new">+ Добавить</a>
    </div>

    <section class="filters">
      <label class="field field--inline">
        <span class="field__label">Поиск</span>
        <input
          type="search"
          name="search"
          placeholder="Название или заметка"
          [(ngModel)]="filters.search"
          (ngModelChange)="applyFilters()"
        />
      </label>

      <label class="field field--inline">
        <span class="field__label">Категория</span>
        <select name="category" [(ngModel)]="filters.category" (ngModelChange)="applyFilters()">
          <option value="">Все категории</option>
          @for (cat of categories(); track cat.slug) {
            <option [value]="cat.slug">{{ cat.name }}</option>
          }
        </select>
      </label>

      <label class="field field--inline">
        <span class="field__label">Статус срока</span>
        <select name="status" [(ngModel)]="filters.status" (ngModelChange)="applyFilters()">
          <option value="">Любой</option>
          <option value="expired">Просрочено</option>
          <option value="soon">Истекает (30 дней)</option>
          <option value="ok">В порядке</option>
        </select>
      </label>

      <label class="field field--inline">
        <span class="field__label">Сортировка</span>
        <select name="sort" [(ngModel)]="filters.sort" (ngModelChange)="applyFilters()">
          <option value="expiry">Срок: сначала ранние</option>
          <option value="-expiry">Срок: сначала поздние</option>
          <option value="name">Название: А–Я</option>
          <option value="-name">Название: Я–А</option>
          <option value="-quantity">Остаток: больше</option>
          <option value="quantity">Остаток: меньше</option>
          <option value="created">Недавно добавленные</option>
        </select>
      </label>

      <button class="btn btn--ghost btn--sm" type="button" (click)="resetFilters()">
        Сбросить
      </button>
    </section>

    @if (loading()) {
      <p class="muted">Загружаем лекарства…</p>
    } @else if (medicines().length === 0) {
      <div class="empty-state">
        <span class="empty-state__icon">💊</span>
        <h2>Ничего не найдено</h2>
        <p class="muted">
          @if (hasFilters()) {
            Попробуйте изменить условия поиска или сбросить фильтры.
          } @else {
            Добавьте первое лекарство, чтобы начать следить за сроками.
          }
        </p>
        <a class="btn btn--primary" routerLink="/app/medicines/new">Добавить лекарство</a>
      </div>
    } @else {
      <div class="med-grid">
        @for (med of medicines(); track med.id) {
          <app-medicine-card
            [medicine]="med"
            (take)="onTake($event)"
            (remove)="askRemove($event)"
          />
        }
      </div>
    }

    <app-confirm-dialog
      [open]="pendingDelete() !== null"
      title="Удалить лекарство?"
      [message]="
        pendingDelete()
          ? '«' + pendingDelete()!.name + '» будет удалён из аптечки. История приёма сохранится.'
          : ''
      "
      confirmLabel="Удалить"
      (confirm)="confirmRemove()"
      (cancel)="pendingDelete.set(null)"
    />
  `,
})
export class MedicinesComponent {
  private readonly medicineService = inject(MedicineService);
  private readonly categoryService = inject(CategoryService);
  private readonly intakeService = inject(IntakeService);
  private readonly toast = inject(ToastService);

  protected readonly filters: MedicineFilters = { ...DEFAULT_FILTERS };
  protected readonly medicines = signal<Medicine[]>([]);
  protected readonly categories = signal<Category[]>([]);
  protected readonly totalCount = signal(0);
  protected readonly loading = signal(true);
  protected readonly pendingDelete = signal<Medicine | null>(null);

  protected readonly hasFilters = computed(
    () =>
      !!this.filters.search.trim() ||
      !!this.filters.category ||
      !!this.filters.status ||
      this.filters.sort !== DEFAULT_FILTERS.sort
  );

  constructor() {
    this.categoryService.list().subscribe((items) => this.categories.set(items));
    this.loadAll();
    this.applyFilters();
  }

  /** Загружает общее количество (без фильтров) для подписи «из N» */
  private loadAll(): void {
    this.medicineService.list({ ...DEFAULT_FILTERS, sort: 'created' }).subscribe({
      next: (all) => this.totalCount.set(all.length),
    });
  }

  /** Перезапрашивает список с текущими фильтрами — запрос уходит в сервис */
  protected applyFilters(): void {
    this.loading.set(true);
    this.medicineService.list(this.filters).subscribe({
      next: (items) => {
        this.medicines.set(items);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('Не удалось загрузить список лекарств');
      },
    });
  }

  protected resetFilters(): void {
    Object.assign(this.filters, DEFAULT_FILTERS);
    this.applyFilters();
  }

  /** Быстрая отметка приёма прямо с карточки */
  protected onTake(med: Medicine): void {
    this.intakeService
      .create({
        medicineId: med.id,
        takenAt: new Date().toISOString(),
        dose: med.dosage || '1 приём',
        note: '',
      })
      .subscribe({
        next: () => {
          this.toast.success(`Приём «${med.name}» записан в историю`);
          // Уменьшаем остаток, если он есть
          if (med.quantity > 0) {
            this.medicineService
              .update(med.id, { ...med, quantity: med.quantity - 1 })
              .subscribe({
                next: () => {
                  this.applyFilters();
                  this.loadAll();
                },
              });
          }
        },
        error: () => this.toast.error('Не удалось записать приём'),
      });
  }

  protected askRemove(med: Medicine): void {
    this.pendingDelete.set(med);
  }

  protected confirmRemove(): void {
    const med = this.pendingDelete();
    if (!med) return;

    this.medicineService.remove(med.id).subscribe({
      next: () => {
        this.pendingDelete.set(null);
        this.toast.success('Лекарство удалено');
        this.applyFilters();
        this.loadAll();
      },
      error: () => {
        this.pendingDelete.set(null);
        this.toast.error('Не удалось удалить лекарство');
      },
    });
  }

  // Доступ к константам форм в шаблоне (если понадобится расширить фильтры)
  protected readonly forms = MEDICINE_FORMS;
  protected readonly sortOptions: MedicineSort[] = ['expiry', '-expiry', 'name', '-name'];
  // Используется для проверки статуса в фильтрах, чтобы не тянуть util в шаблон
  protected readonly statusOf = expiryStatus;
}