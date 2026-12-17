import { Component, EventEmitter, Input, Output } from '@angular/core';

/** Модальное окно подтверждения (используется при удалении записей) */
@Component({
  selector: 'app-confirm-dialog',
  template: `
    @if (open) {
      <div class="modal-backdrop" (click)="cancel.emit()"></div>
      <div class="modal" role="dialog" aria-modal="true" [attr.aria-label]="title">
        <h2 class="modal__title">{{ title }}</h2>
        <p class="modal__text">{{ message }}</p>
        <div class="modal__actions">
          <button type="button" class="btn btn--ghost" (click)="cancel.emit()">Отмена</button>
          <button type="button" class="btn btn--danger" (click)="confirm.emit()">
            {{ confirmLabel }}
          </button>
        </div>
      </div>
    }
  `,
})
export class ConfirmDialogComponent {
  @Input() open = false;
  @Input() title = 'Подтвердите действие';
  @Input() message = 'Действие нельзя отменить.';
  @Input() confirmLabel = 'Удалить';

  @Output() confirm = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();
}