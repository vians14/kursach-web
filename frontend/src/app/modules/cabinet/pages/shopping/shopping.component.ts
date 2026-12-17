import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MedicineService } from '../../../../core/services/medicine.service';
import { CategoryService } from '../../../../core/services/category.service';
import { ExportService, type ExportOptions } from '../../../../core/services/export.service';
import { ToastService } from '../../../../core/services/toast.service';
import { DEFAULT_FILTERS, type Medicine } from '../../../../core/models/medicine.model';
import { DateRuPipe } from '../../../../shared/pipes/date-ru.pipe';
import { ExpiryLeftPipe } from '../../../../shared/pipes/date-ru.pipe';

/**
 * Экран «Список в аптеку»: показывает позиции, которые пора купить,
 * и даёт выгрузить их текстом, CSV, копированием или на печать.
 */
@Component({
  selector: 'app-shopping',
  imports: [FormsModule, DateRuPipe, ExpiryLeftPipe],
  template: `
    <div class="page-head">
      <div>
        <h1>Список в аптеку</h1>
        <p class="page-head__lead">
          Позиции, которые закончились, просрочены или истекают в течение 30 дней
        </p>
      </div>
    </div>

    <section class="filters">
      <label class="checkbox">
        <input
          type="checkbox"
          [ngModel]="options().includeExpired"
          (ngModelChange)="setOption('includeExpired', $event)"
        />
        <span>Включать просроченные</span>
      </label>
      <label class="checkbox">
        <input
          type="checkbox"
          [ngModel]="options().includeEmpty"
          (ngModelChange)="setOption('includeEmpty', $event)"
        />
        <span>Включать закончившиеся</span>
      </label>
      <label class="checkbox">
        <input
          type="checkbox"
          [ngModel]="options().withCategory"
          (ngModelChange)="setOption('withCategory', $event)"
        />
        <span>Указывать категорию</span>
      </label>
    </section>

    @if (loading()) {
      <p class="muted">Загружаем список…</p>
    } @else if (items().length === 0) {
      <div class="empty-state">
        <span class="empty-state__icon">🛒</span>
        <h2>Покупать пока нечего</h2>
        <p class="muted">В аптечке нет лекарств, которые требуют пополнения.</p>
      </div>
    } @else {
      <section class="panel panel--preview">
        <header class="panel__head">
          <h2>К покупке: {{ items().length }}</h2>
        </header>
        <pre class="export-preview">{{ previewText() }}</pre>
      </section>

      <section class="export-actions">
        <button class="btn btn--primary" type="button" (click)="downloadTxt()">
          Скачать TXT
        </button>
        <button class="btn btn--primary" type="button" (click)="downloadCsv()">
          Скачать CSV (Excel)
        </button>
        <button class="btn btn--ghost" type="button" (click)="copyText()">
          Скопировать
        </button>
        <button class="btn btn--ghost" type="button" (click)="printList()">
          Печать
        </button>
      </section>

      <section class="panel">
        <div class="table-wrap"><table class="table">
          <thead>
            <tr>
              <th>Лекарство</th>
              <th>Остаток</th>
              <th>Годен до</th>
              <th>Срок</th>
            </tr>
          </thead>
          <tbody>
            @for (med of items(); track med.id) {
              <tr>
                <td>
                  <strong>{{ med.name }}</strong>
                  <span class="muted"> · {{ med.form }} {{ med.dosage }}</span>
                </td>
                <td [class.is-zero]="med.quantity === 0">{{ med.quantity }}</td>
                <td>{{ med.expiryDate | dateRu }}</td>
                <td>{{ med.expiryDate | expiryLeft }}</td>
              </tr>
            }
          </tbody>
        </table></div>
      </section>
    }
  `,
})
export class ShoppingComponent {
  private readonly medicineService = inject(MedicineService);
  private readonly categoryService = inject(CategoryService);
  private readonly exportService = inject(ExportService);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(true);
  private readonly medicines = signal<Medicine[]>([]);

  /**
   * Категории нужны для подписи в экспорте. Читаем их через computed —
   * когда справочник догрузится, и превью, и файлы пересчитаются сами.
   */
  private readonly categoriesReady = computed(() => this.categoryService.items().length);

  protected readonly options = signal<ExportOptions>({
    includeEmpty: true,
    includeExpired: true,
    withCategory: true,
  });

  protected setOption(key: keyof ExportOptions, value: boolean): void {
    this.options.update((current) => ({ ...current, [key]: value }));
  }

  /** Позиции к покупке пересчитываются при изменении чекбоксов */
  protected readonly items = computed(() =>
    this.exportService.filterForShopping(this.medicines(), this.options())
  );

  protected readonly previewText = computed(() => {
    // Зависимость от сигнала категорий: при догрузке текста пересчитается
    this.categoriesReady();
    return this.exportService.buildText(this.medicines(), this.options());
  });

  constructor() {
    this.categoryService.list().subscribe();
    this.medicineService.list(DEFAULT_FILTERS).subscribe({
      next: (items) => {
        this.medicines.set(items);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('Не удалось загрузить лекарства');
      },
    });
  }

  protected downloadTxt(): void {
    const text = this.exportService.buildText(this.medicines(), this.options());
    this.exportService.download(`apteka-${this.dateStamp()}.txt`, text);
    this.toast.success('Файл TXT скачан');
  }

  protected downloadCsv(): void {
    const csv = this.exportService.buildCsv(this.medicines(), this.options());
    this.exportService.download(`apteka-${this.dateStamp()}.csv`, csv, 'text/csv;charset=utf-8');
    this.toast.success('Файл CSV скачан');
  }

  protected async copyText(): Promise<void> {
    const ok = await this.exportService.copy(this.previewText());
    if (ok) this.toast.success('Список скопирован в буфер');
    else this.toast.error('Не удалось скопировать — скачайте файл');
  }

  protected printList(): void {
    this.exportService.print(this.medicines(), this.options());
  }

  private dateStamp(): string {
    return new Date().toISOString().slice(0, 10);
  }
}