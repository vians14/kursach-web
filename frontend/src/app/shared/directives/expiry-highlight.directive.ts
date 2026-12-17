import { Directive, ElementRef, HostBinding, Input, OnChanges, inject } from '@angular/core';
import { daysLeft, expiryStatus } from '../../core/utils/expiry.util';

/**
 * Кастомная директива подсветки по сроку годности.
 *
 * Использование:
 *   <article [appExpiryHighlight]="medicine.expiryDate">…</article>
 *
 * Действие: вешает CSS-класс .expiry--expired / .expiry--soon / .expiry--ok,
 * который определён в styles.css (красный / жёлтый / зелёный фон + рамка).
 */
@Directive({
  selector: '[appExpiryHighlight]',
})
export class ExpiryHighlightDirective implements OnChanges {
  /** ISO-дата срока годности */
  @Input({ required: true }) appExpiryHighlight!: string;

  /** Сколько дней считать «истекает скоро» (по умолчанию 30) */
  @Input() soonDays = 30;

  private readonly el = inject(ElementRef<HTMLElement>);

  @HostBinding('class.expiry--expired') expired = false;
  @HostBinding('class.expiry--soon') soon = false;
  @HostBinding('class.expiry--ok') ok = false;

  ngOnChanges(): void {
    if (!this.appExpiryHighlight) return;

    const status = expiryStatus(this.appExpiryHighlight);
    const left = daysLeft(this.appExpiryHighlight);

    this.expired = status === 'expired';
    // «Скоро» — с учётом настраиваемого порога, а не только зашитых 30 дней
    this.soon = !this.expired && left <= this.soonDays;
    this.ok = !this.expired && !this.soon;

    this.el.nativeElement.classList.add('expiry-card');
  }
}