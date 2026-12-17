import { Component, computed, inject, signal } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { take } from 'rxjs';
import { MedicineService } from '../../../../core/services/medicine.service';
import { CategoryService } from '../../../../core/services/category.service';
import { ToastService } from '../../../../core/services/toast.service';
import { httpErrorMessage } from '../../../../core/utils/http.util';
import {
  MEDICINE_FORMS,
  type Medicine,
  type MedicineForm,
  type MedicinePayload,
} from '../../../../core/models/medicine.model';
import type { Category } from '../../../../core/models/category.model';
import { DateRuPipe } from '../../../../shared/pipes/date-ru.pipe';

/**
 * Форма создания и редактирования лекарства на Reactive Forms.
 * Один компонент обслуживает два маршрута:
 *   /app/medicines/new      — режим создания
 *   /app/medicines/:id/edit — режим редактирования (данные грузятся по id)
 */
@Component({
  selector: 'app-medicine-form',
  imports: [ReactiveFormsModule, RouterLink, DateRuPipe],
  template: `
    <div class="page-head">
      <div>
        <h1>{{ isEdit() ? 'Редактирование лекарства' : 'Новое лекарство' }}</h1>
        <p class="page-head__lead">
          {{ isEdit() ? 'Изменения сохранятся в вашей аптечке' : 'Заполните карточку препарата' }}
        </p>
      </div>
      <a class="btn btn--ghost" routerLink="/app/medicines">← К каталогу</a>
    </div>

    @if (error()) {
      <div class="alert alert--error">{{ error() }}</div>
    }

    @if (loading()) {
      <p class="muted">Загружаем данные…</p>
    } @else {
      <form class="form-card" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="form-grid">
          <label class="field">
            <span class="field__label">Название *</span>
            <input
              type="text"
              formControlName="name"
              placeholder="Например, Парацетамол"
              [class.is-invalid]="isInvalid('name')"
            />
            @if (isInvalid('name')) {
              <span class="field__error">Минимум 2 символа</span>
            }
          </label>

          <label class="field">
            <span class="field__label">Категория *</span>
            <select formControlName="categorySlug" [class.is-invalid]="isInvalid('categorySlug')">
              <option value="" disabled>Выберите категорию</option>
              @for (cat of categories(); track cat.slug) {
                <option [value]="cat.slug">{{ cat.name }}</option>
              }
            </select>
            @if (isInvalid('categorySlug')) {
              <span class="field__error">Выберите категорию</span>
            }
          </label>

          <label class="field">
            <span class="field__label">Лекарственная форма</span>
            <select formControlName="form">
              @for (f of forms; track f) {
                <option [value]="f">{{ f }}</option>
              }
            </select>
          </label>

          <label class="field">
            <span class="field__label">Дозировка</span>
            <input type="text" formControlName="dosage" placeholder="500 мг" />
          </label>

          <label class="field">
            <span class="field__label">Количество (упаковок)</span>
            <input
              type="number"
              formControlName="quantity"
              min="0"
              step="1"
              placeholder="1"
              [class.is-invalid]="isInvalid('quantity')"
            />
            @if (isInvalid('quantity')) {
              <span class="field__error">Целое число не меньше 0</span>
            }
          </label>

          <label class="field">
            <span class="field__label">Годен до *</span>
            <input
              type="date"
              formControlName="expiryDate"
              [class.is-invalid]="isInvalid('expiryDate')"
            />
            @if (isInvalid('expiryDate')) {
              <span class="field__error">Укажите дату годности</span>
            }
            @if (form.controls.expiryDate.value) {
              <span class="field__hint">
                {{ form.controls.expiryDate.value | dateRu }}
              </span>
            }
          </label>

          <label class="field">
            <span class="field__label">Время напоминания</span>
            <input type="time" formControlName="reminderTime" />
            <span class="field__hint">Оставьте пустым, если напоминание не нужно</span>
          </label>
        </div>

        <label class="field">
          <span class="field__label">Заметка</span>
          <textarea
            rows="3"
            formControlName="notes"
            placeholder="Например: принимать после еды, назначение врача"
          ></textarea>
        </label>

        <div class="form-card__actions">
          <button class="btn btn--primary" type="submit" [disabled]="saving()">
            {{ saving() ? 'Сохраняем…' : isEdit() ? 'Сохранить изменения' : 'Добавить в аптечку' }}
          </button>
          <a class="btn btn--ghost" routerLink="/app/medicines">Отмена</a>
        </div>
      </form>
    }
  `,
})
export class MedicineFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly medicineService = inject(MedicineService);
  private readonly categoryService = inject(CategoryService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly forms = MEDICINE_FORMS;
  protected readonly categories = signal<Category[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal('');

  /** id из маршрута; null — значит режим создания */
  private readonly medicineId = signal<number | null>(null);
  protected readonly isEdit = computed(() => this.medicineId() !== null);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    categorySlug: ['', [Validators.required]],
    form: ['таблетки' as MedicineForm, [Validators.required]],
    dosage: [''],
    quantity: [1, [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)]],
    expiryDate: ['', [Validators.required]],
    notes: [''],
    reminderTime: [''],
  });

  constructor() {
    this.categoryService.list().subscribe((items) => this.categories.set(items));

    // withComponentInputBinding() кладёт параметры маршрута в route.snapshot.paramMap
    this.route.paramMap.pipe(take(1)).subscribe((params) => {
      const raw = params.get('id');
      if (raw) {
        const id = Number(raw);
        if (Number.isFinite(id) && id > 0) {
          this.medicineId.set(id);
          this.loadMedicine(id);
        } else {
          this.error.set('Некорректный идентификатор лекарства');
        }
      }
    });
  }

  private loadMedicine(id: number): void {
    this.loading.set(true);
    this.medicineService.getById(id).subscribe({
      next: (med) => {
        this.patchForm(med);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(httpErrorMessage(err, 'Лекарство не найдено'));
      },
    });
  }

  private patchForm(med: Medicine): void {
    this.form.patchValue({
      name: med.name,
      categorySlug: med.categorySlug,
      form: med.form,
      dosage: med.dosage,
      quantity: med.quantity,
      expiryDate: med.expiryDate.slice(0, 10),
      notes: med.notes,
      reminderTime: med.reminderTime,
    });
  }

  protected isInvalid(control: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[control];
    return c.invalid && (c.dirty || c.touched);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const payload: MedicinePayload = {
      name: value.name.trim(),
      categorySlug: value.categorySlug,
      form: value.form,
      dosage: value.dosage.trim(),
      quantity: Number(value.quantity),
      expiryDate: value.expiryDate,
      notes: value.notes.trim(),
      reminderTime: value.reminderTime,
    };

    this.saving.set(true);
    this.error.set('');

    const id = this.medicineId();
    const request =
      id === null
        ? this.medicineService.create(payload)
        : this.medicineService.update(id, payload);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success(id === null ? 'Лекарство добавлено' : 'Изменения сохранены');
        void this.router.navigate(['/app/medicines']);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(httpErrorMessage(err, 'Не удалось сохранить лекарство'));
      },
    });
  }
}