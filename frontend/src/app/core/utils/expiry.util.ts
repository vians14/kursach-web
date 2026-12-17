import { ExpiryStatus } from '../models/medicine.model';

/**
 * Сколько календарных дней осталось до истечения срока годности.
 * 0 — истекает сегодня, отрицательное — уже просрочено.
 */
export function daysLeft(isoDate: string, now: Date = new Date()): number {
  const expiry = new Date(`${isoDate}T00:00:00`);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((expiry.getTime() - today.getTime()) / 86_400_000);
}

/**
 * Статус срока годности:
 *  expired — срок прошёл;
 *  soon    — истекает в течение 30 дней (включая сегодня);
 *  ok      — ещё есть запас.
 */
export function expiryStatus(isoDate: string, now: Date = new Date()): ExpiryStatus {
  const days = daysLeft(isoDate, now);
  if (days < 0) return 'expired';
  if (days <= 30) return 'soon';
  return 'ok';
}

/** Формат даты для интерфейса: '2027-05-12' → '12.05.2027' */
export function formatDateRu(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const parts = isoDate.slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

/** Формат даты и времени для истории приёма (локальное время пользователя) */
export function formatDateTimeRu(isoDateTime: string | null | undefined): string {
  if (!isoDateTime) return '—';
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) return isoDateTime;
  return date.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}