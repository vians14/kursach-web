import { Component, EventEmitter, Input, Output, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Medicine } from '../../core/models/medicine.model';
import { CategoryService } from '../../core/services/category.service';
import { ExpiryHighlightDirective } from '../directives/expiry-highlight.directive';
import { DateRuPipe, ExpiryLeftPipe, PluralRuPipe } from '../pipes/date-ru.pipe';
import { daysLeft, expiryStatus } from '../../core/utils/expiry.util';

/**
 * Карточка лекарства — переиспользуемый презентационный компонент.
 * Подсветка по сроку годности выполняется кастомной директивой
 * [appExpiryHighlight], форматирование — pipe'ами.
 */
@Component({
  selector: 'app-medicine-card',
  imports: [RouterLink, ExpiryHighlightDirective, DateRuPipe, ExpiryLeftPipe, PluralRuPipe],
  template: `
    <article class="med-card" [appExpiryHighlight]="medicine.expiryDate">
      <header class="med-card__head">
        <div>
          <h3 class="med-card__title">{{ medicine.name }}</h3>
          <span class="med-card__cat">
            {{ categoryName() }} · {{ medicine.form }}
            @if (medicine.dosage) {
              · {{ medicine.dosage }}
            }
          </span>
        </div>
        <span class="pill" [class]="'pill ' + pillClass()">{{ statusLabel() }}</span>
      </header>

      <dl class="med-card__facts">
        <div>
          <dt>Годен до</dt>
          <dd>{{ medicine.expiryDate | dateRu }}</dd>
        </div>
        <div>
          <dt>Срок</dt>
          <dd>{{ medicine.expiryDate | expiryLeft }}</dd>
        </div>
        <div>
          <dt>Остаток</dt>
          <dd [class.is-zero]="medicine.quantity === 0">
            {{ medicine.quantity }}
            {{ medicine.quantity | pluralRu: 'упаковка' : 'упаковки' : 'упаковок' }}
          </dd>
        </div>
      </dl>

      @if (medicine.notes) {
        <p class="med-card__notes">{{ medicine.notes }}</p>
      }

      @if (medicine.reminderTime) {
        <p class="med-card__reminder">🔔 Напоминание в {{ medicine.reminderTime }}</p>
      }

      <footer class="med-card__actions">
        <button class="btn btn--sm btn--ghost" type="button" (click)="take.emit(medicine)">
          Принял
        </button>
        <a class="btn btn--sm btn--ghost" [routerLink]="['/app/medicines', medicine.id, 'edit']">
          Изменить
        </a>
        <button class="btn btn--sm btn--danger-ghost" type="button" (click)="remove.emit(medicine)">
          Удалить
        </button>
      </footer>
    </article>
  `,
})
export class MedicineCardComponent {
  private readonly categories = inject(CategoryService);

  @Input({ required: true }) medicine!: Medicine;

  @Output() take = new EventEmitter<Medicine>();
  @Output() remove = new EventEmitter<Medicine>();

  protected readonly categoryName = computed(() => this.categories.nameFor(this.medicine.categorySlug));

  protected readonly statusLabel = computed(() => {
    const status = expiryStatus(this.medicine.expiryDate);
    if (status === 'expired') return 'просрочено';
    if (status === 'soon') return 'истекает';
    return 'в порядке';
  });

  protected readonly pillClass = computed(() => {
    const status = expiryStatus(this.medicine.expiryDate);
    return status === 'expired' ? 'pill--red' : status === 'soon' ? 'pill--amber' : 'pill--green';
  });

  protected readonly left = computed(() => daysLeft(this.medicine.expiryDate));
}