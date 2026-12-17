import { Pipe, PipeTransform } from '@angular/core';
import { daysLeft, formatDateRu } from '../../core/utils/expiry.util';

/**
 * Pipe для форматирования дат: '2027-05-12' → '12.05.2027'.
 * Использование: {{ medicine.expiryDate | dateRu }}
 */
@Pipe({ name: 'dateRu' })
export class DateRuPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return formatDateRu(value);
  }
}

/**
 * Pipe «сколько дней осталось»: -3 → 'просрочено на 3 дн.',
 * 0 → 'истекает сегодня', 7 → 'осталось 7 дн.'
 */
@Pipe({ name: 'expiryLeft' })
export class ExpiryLeftPipe implements PipeTransform {
  transform(isoDate: string | null | undefined, now: Date = new Date()): string {
    if (!isoDate) return '';
    const days = daysLeft(isoDate, now);
    if (days < 0) return `просрочено на ${Math.abs(days)} дн.`;
    if (days === 0) return 'истекает сегодня';
    if (days === 1) return 'остался 1 день';
    if (days < 5) return `осталось ${days} дня`;
    return `осталось ${days} дн.`;
  }
}

/**
 * Pipe склонения количества: 1 таблетка / 2 таблетки / 5 таблеток.
 * Принимает число и три формы: {{ qty | pluralRu:'таблетка':'таблетки':'таблеток' }}
 */
@Pipe({ name: 'pluralRu' })
export class PluralRuPipe implements PipeTransform {
  transform(count: number, one: string, few: string, many: string): string {
    const n = Math.abs(count) % 100;
    const n1 = n % 10;
    if (n > 10 && n < 20) return many;
    if (n1 > 1 && n1 < 5) return few;
    if (n1 === 1) return one;
    return many;
  }
}