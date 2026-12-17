import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../../../../core/services/admin.service';
import { CategoryService } from '../../../../../core/services/category.service';
import { ToastService } from '../../../../../core/services/toast.service';
import { httpErrorMessage } from '../../../../../core/utils/http.util';
import { ConfirmDialogComponent } from '../../../../../shared/components/confirm-dialog.component';

/** Категория с количеством лекарств — приходит из админского эндпоинта */
interface CategoryUsage {
  slug: string;
  name: string;
  color: string;
  usedCount: number;
}

/**
 * Управление справочником категорий: добавление, переименование, удаление.
 * Удалить категорию, в которой есть лекарства, нельзя — сервер это проверит.
 */
@Component({
  selector: 'app-admin-categories',
  imports: [ReactiveFormsModule, RouterLink, ConfirmDialogComponent],
  template: `
    <div class="page-head">
      <div>
        <h1>Панель управления</h1>
        <p class="page-head__lead">Категории, по которым раскладываются лекарства</p>
      </div>
    </div>

    <nav class="admin-tabs">
      <a routerLink="/app/admin/users">Пользователи</a>
      <a routerLink="/app/admin/categories" class="is-active">Категории</a>
    </nav>

    <div class="admin-grid">
      <section class="panel">
        <header class="panel__head">
          <h2>Категории</h2>
          <span class="small">Всего: {{ categories().length }}</span>
        </header>

        @if (loading()) {
          <p class="empty">Загружаем категории…</p>
        } @else if (categories().length === 0) {
          <p class="empty">Категорий пока нет — добавьте первую.</p>
        } @else {
          <div class="table-wrap"><table class="table">
            <thead>
              <tr>
                <th>Название</th>
                <th>Slug</th>
                <th class="table__num">Лекарств</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (cat of categories(); track cat.slug) {
                <tr>
                  <td>
                    <span class="swatch" [style.background]="cat.color"></span>
                    <strong>{{ cat.name }}</strong>
                  </td>
                  <td class="small">{{ cat.slug }}</td>
                  <td class="table__num">{{ cat.usedCount }}</td>
                  <td class="table__actions">
                    <button class="btn btn--sm btn--ghost" type="button" (click)="edit(cat)">
                      Изменить
                    </button>
                    <button
                      class="btn btn--sm btn--danger-ghost"
                      type="button"
                      (click)="askRemove(cat)"
                    >
                      Удалить
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table></div>
        }
      </section>

      <section class="form-card">
        <h2 class="form-card__title">
          {{ editingSlug() ? 'Изменить категорию' : 'Новая категория' }}
        </h2>

        @if (error()) {
          <div class="alert alert--error">{{ error() }}</div>
        }

        <form [formGroup]="form" (ngSubmit)="save()" novalidate>
          <label class="field">
            <span class="field__label">Slug (латиницей, для ссылок)</span>
            <input
              type="text"
              formControlName="slug"
              placeholder="например, vitamins"
              [readOnly]="!!editingSlug()"
            />
            <span class="field__hint">
              {{
                editingSlug()
                  ? 'Slug менять нельзя: на него ссылаются лекарства'
                  : 'Только строчные латинские буквы, цифры и дефис'
              }}
            </span>
          </label>

          <label class="field">
            <span class="field__label">Название</span>
            <input type="text" formControlName="name" placeholder="Витамины" />
          </label>

          <label class="field">
            <span class="field__label">Цвет метки</span>
            <div style="display: flex; gap: 10px; align-items: center">
              <input
                type="color"
                formControlName="color"
                style="width: 54px; height: 38px; padding: 2px; flex: none"
              />
              <input type="text" formControlName="colorText" placeholder="#22c55e" style="flex: 1" />
            </div>
          </label>

          <div class="form-card__actions">
            <button class="btn btn--primary" type="submit" [disabled]="saving()">
              {{ saving() ? 'Сохраняем…' : editingSlug() ? 'Сохранить' : 'Добавить' }}
            </button>
            @if (editingSlug()) {
              <button class="btn btn--ghost" type="button" (click)="reset()">Отмена</button>
            }
          </div>
        </form>
      </section>
    </div>

    <app-confirm-dialog
      [open]="pendingDelete() !== null"
      title="Удалить категорию?"
      [message]="
        pendingDelete()
          ? 'Категория «' +
            pendingDelete()!.name +
            '» будет удалена. Если в ней есть лекарства, удалить не получится.'
          : ''
      "
      confirmLabel="Удалить"
      (confirm)="confirmRemove()"
      (cancel)="pendingDelete.set(null)"
    />
  `,
})
export class AdminCategoriesComponent {
  private readonly admin = inject(AdminService);
  private readonly categoryService = inject(CategoryService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly categories = signal<CategoryUsage[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly editingSlug = signal<string | null>(null);
  protected readonly error = signal('');
  protected readonly pendingDelete = signal<CategoryUsage | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    slug: ['', [Validators.required, Validators.pattern(/^[a-z0-9-]+$/)]],
    name: ['', [Validators.required, Validators.minLength(2)]],
    color: ['#64748b'],
    colorText: ['#64748b'],
  });

  constructor() {
    this.load();
  }

  /** Перезагружаем список категорий и обновляем кеш общего справочника */
  private load(): void {
    this.loading.set(true);

    this.admin.listCategories().subscribe({
      next: (items) => {
        this.categories.set(items);
        this.loading.set(false);
        this.categoryService.reload();
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.error(httpErrorMessage(err, 'Не удалось загрузить категории'));
      },
    });
  }

  protected edit(cat: CategoryUsage): void {
    this.editingSlug.set(cat.slug);
    this.error.set('');
    this.form.setValue({
      slug: cat.slug,
      name: cat.name,
      color: cat.color,
      colorText: cat.color,
    });
  }

  protected reset(): void {
    this.editingSlug.set(null);
    this.error.set('');
    this.form.reset({ slug: '', name: '', color: '#64748b', colorText: '#64748b' });
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const payload = {
      slug: value.slug,
      name: value.name.trim(),
      color: value.colorText?.trim() || value.color,
    };

    this.saving.set(true);
    this.error.set('');

    const editing = this.editingSlug();
    const request = editing
      ? this.admin.updateCategory(editing, payload)
      : this.admin.createCategory(payload);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success(editing ? 'Категория изменена' : 'Категория добавлена');
        this.reset();
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(httpErrorMessage(err, 'Не удалось сохранить категорию'));
      },
    });
  }

  protected askRemove(cat: CategoryUsage): void {
    this.pendingDelete.set(cat);
  }

  protected confirmRemove(): void {
    const cat = this.pendingDelete();
    if (!cat) return;

    this.admin.removeCategory(cat.slug).subscribe({
      next: () => {
        this.pendingDelete.set(null);
        this.toast.success('Категория удалена');
        this.load();
      },
      error: (err) => {
        this.pendingDelete.set(null);
        this.toast.error(httpErrorMessage(err, 'Не удалось удалить категорию'));
      },
    });
  }
}