import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { MedicineService } from '../../../../core/services/medicine.service';
import { IntakeService } from '../../../../core/services/intake.service';
import { ToastService } from '../../../../core/services/toast.service';
import { DEFAULT_FILTERS, type Medicine } from '../../../../core/models/medicine.model';
import type { Intake } from '../../../../core/models/intake.model';
import { httpErrorMessage } from '../../../../core/utils/http.util';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog.component';

/**
 * Личная история приёма: список записей, добавление и удаление.
 * Связать запись можно с любым лекарством из каталога.
 */
@Component({
  selector: 'app-history',
  imports: [ReactiveFormsModule, DatePipe, ConfirmDialogComponent],
  template: `
    <div class="page-head">
      <div>
        <h1>История приёма</h1>
        <p class="page-head__lead">Всего записей: {{ intakes().length }}</p>
      </div>
    </div>

    <section class="form-card form-card--compact">
      <h2 class="form-card__title">Добавить запись</h2>
      @if (error()) {
        <div class="alert alert--error">{{ error() }}</div>
      }
      <form class="form-row" [formGroup]="form" (ngSubmit)="addIntake()" novalidate>
        <label class="field">
          <span class="field__label">Лекарство</span>
          <select formControlName="medicineId">
            <option [ngValue]="null" disabled>Выберите из аптечки</option>
            @for (med of medicines(); track med.id) {
              <option [ngValue]="med.id">{{ med.name }}</option>
            }
          </select>
        </label>

        <label class="field">
          <span class="field__label">Дата и время</span>
          <input type="datetime-local" formControlName="takenAt" />
        </label>

        <label class="field">
          <span class="field__label">Доза</span>
          <input type="text" formControlName="dose" placeholder="1 таблетка" />
        </label>

        <label class="field">
          <span class="field__label">Заметка</span>
          <input type="text" formControlName="note" placeholder="После еды" />
        </label>

        <button class="btn btn--primary" type="submit" [disabled]="saving()">
          {{ saving() ? 'Сохраняем…' : 'Записать приём' }}
        </button>
      </form>
    </section>

    @if (loading()) {
      <p class="muted">Загружаем историю…</p>
    } @else if (intakes().length === 0) {
      <div class="empty-state">
        <span class="empty-state__icon">📝</span>
        <h2>История пуста</h2>
        <p class="muted">Отмечайте приём лекарств — записи появятся здесь.</p>
      </div>
    } @else {
      <section class="panel">
        <div class="table-wrap"><table class="table">
          <thead>
            <tr>
              <th>Дата и время</th>
              <th>Лекарство</th>
              <th>Доза</th>
              <th>Заметка</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (item of intakes(); track item.id) {
              <tr>
                <td>{{ item.takenAt | date: 'dd.MM.yyyy HH:mm' }}</td>
                <td>
                  @if (item.medicineName) {
                    {{ item.medicineName }}
                  } @else {
                    <span class="muted">лекарство удалено</span>
                  }
                </td>
                <td>{{ item.dose || '—' }}</td>
                <td>{{ item.note || '—' }}</td>
                <td class="table__actions">
                  <button
                    class="btn btn--sm btn--danger-ghost"
                    type="button"
                    (click)="pendingDelete.set(item)"
                  >
                    Удалить
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table></div>
      </section>
    }

    <app-confirm-dialog
      [open]="pendingDelete() !== null"
      title="Удалить запись?"
      message="Запись об этом приёме будет удалена из истории."
      (confirm)="confirmDelete()"
      (cancel)="pendingDelete.set(null)"
    />
  `,
})
export class HistoryComponent {
  private readonly fb = inject(FormBuilder);
  private readonly medicineService = inject(MedicineService);
  private readonly intakeService = inject(IntakeService);
  private readonly toast = inject(ToastService);

  protected readonly medicines = signal<Medicine[]>([]);
  protected readonly intakes = signal<Intake[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly pendingDelete = signal<Intake | null>(null);

  protected readonly form = this.fb.group({
    medicineId: [null as number | null, [Validators.required]],
    takenAt: [this.nowLocal(), [Validators.required]],
    dose: [''],
    note: [''],
  });

  constructor() {
    this.refresh();
    this.medicineService.list({ ...DEFAULT_FILTERS, sort: 'name' }).subscribe({
      next: (items) => this.medicines.set(items),
    });
  }

  private nowLocal(): string {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  private refresh(): void {
    this.loading.set(true);
    this.intakeService.list().subscribe({
      next: (items) => {
        this.intakes.set(items);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('Не удалось загрузить историю');
      },
    });
  }

  protected addIntake(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { medicineId, takenAt, dose, note } = this.form.getRawValue();
    if (medicineId === null) return;

    this.saving.set(true);
    this.error.set('');

    this.intakeService
      .create({
        medicineId,
        takenAt: new Date(takenAt ?? '').toISOString(),
        dose: dose ?? '',
        note: note ?? '',
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.toast.success('Приём записан');
          this.form.patchValue({ dose: '', note: '', takenAt: this.nowLocal() });
          this.refresh();
        },
        error: (err) => {
          this.saving.set(false);
          this.error.set(httpErrorMessage(err, 'Не удалось сохранить запись'));
        },
      });
  }

  protected confirmDelete(): void {
    const item = this.pendingDelete();
    if (!item) return;

    this.intakeService.remove(item.id).subscribe({
      next: () => {
        this.pendingDelete.set(null);
        this.toast.success('Запись удалена');
        this.refresh();
      },
      error: () => {
        this.pendingDelete.set(null);
        this.toast.error('Не удалось удалить запись');
      },
    });
  }
}