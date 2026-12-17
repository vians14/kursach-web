/**
 * Расчёт статуса срока годности — используется сервисом лекарств
 * для фильтра ?status=expired|soon|ok.
 * Та же логика продублирована на клиенте в expiry.util.ts.
 */
export type ExpiryStatus = 'expired' | 'soon' | 'ok';

export function daysLeft(isoDate: string, now: Date = new Date()): number {
  const expiry = new Date(`${isoDate}T00:00:00`);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((expiry.getTime() - today.getTime()) / 86_400_000);
}

export function expiryStatus(isoDate: string, now: Date = new Date()): ExpiryStatus {
  const days = daysLeft(isoDate, now);
  if (days < 0) return 'expired';
  if (days <= 30) return 'soon';
  return 'ok';
}