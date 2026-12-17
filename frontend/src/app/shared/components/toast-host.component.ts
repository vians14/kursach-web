import { Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';

/** Контейнер всплывающих уведомлений — вставляется один раз в корневой layout */
@Component({
  selector: 'app-toast-host',
  template: `
    <div class="toast-host" aria-live="polite">
      @for (toast of toasts.toasts(); track toast.id) {
        <div class="toast" [class]="'toast toast--' + toast.kind" (click)="toasts.dismiss(toast.id)">
          <span class="toast__icon">{{ icon(toast.kind) }}</span>
          <span class="toast__text">{{ toast.text }}</span>
        </div>
      }
    </div>
  `,
})
export class ToastHostComponent {
  protected readonly toasts = inject(ToastService);

  protected icon(kind: string): string {
    return kind === 'success' ? '✓' : kind === 'error' ? '✕' : 'i';
  }
}