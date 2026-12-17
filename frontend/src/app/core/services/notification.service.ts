import { Injectable, inject, signal } from '@angular/core';
import type { Medicine } from '../models/medicine.model';
import { ToastService } from './toast.service';

const FIRED_KEY = 'medkit_notified';

/**
 * Имитация напоминаний о приёме через Notification API.
 *
 * Логика: раз в 30 секунд проверяем, не наступило ли время reminderTime
 * у какого-нибудь лекарства. Если наступило и сегодня ещё не показывали —
 * показываем системное уведомление. Дату последнего показа храним в localStorage,
 * чтобы не спамить при перезагрузке страницы.
 *
 * Важно: Notification API работает только в защищённом контексте
 * (https:// или http://localhost). При открытии по «голому» IP через http
 * браузер его не даёт — тогда напоминание дублируется обычным всплывающим
 * сообщением внутри страницы, чтобы функционал демонстрировался в любом случае.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly toast = inject(ToastService);

  /** Разрешение браузера: 'default' | 'granted' | 'denied' | 'unsupported' */
  readonly permission = signal<NotificationPermission | 'unsupported'>(this.readPermission());

  private timer: ReturnType<typeof setInterval> | null = null;
  private medicines: Medicine[] = [];

  private readPermission(): NotificationPermission | 'unsupported' {
    return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;
  }

  get isSupported(): boolean {
    return this.permission() !== 'unsupported';
  }

  /** Запрос разрешения у пользователя (вызывается по кнопке) */
  async requestPermission(): Promise<NotificationPermission | 'unsupported'> {
    if (!this.isSupported) return 'unsupported';
    const result = await Notification.requestPermission();
    this.permission.set(result);
    return result;
  }

  /** Запуск фоновой проверки расписания приёма */
  start(medicines: Medicine[]): void {
    this.medicines = medicines;
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), 30_000);
    this.tick();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.medicines = [];
  }

  /** Проверка «сейчас время приёма?» — вынесена отдельно для тестов */
  tick(now: Date = new Date()): void {
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    for (const med of this.medicines) {
      if (!med.reminderTime || med.reminderTime !== hhmm) continue;
      if (med.quantity <= 0) continue;
      if (this.alreadyFired(med.id, today)) continue;

      this.notify(med, today);
      this.markFired(med.id, today);
    }
  }

  private notify(med: Medicine, today: string): void {
    const title = 'Пора принять лекарство';
    const body = `${med.name} — ${med.dosage || med.form}. Остаток: ${med.quantity}.`;

    if (this.permission() === 'granted') {
      new Notification(title, { body, tag: `medkit-${med.id}-${today}` });
      return;
    }

    // Fallback для http по IP: показываем напоминание внутри страницы
    this.toast.info(`⏰ ${title}: ${body}`);
  }

  private alreadyFired(medicineId: number, date: string): boolean {
    return this.readFired()[this.key(medicineId, date)] === true;
  }

  private markFired(medicineId: number, date: string): void {
    const map = this.readFired();
    map[this.key(medicineId, date)] = true;
    localStorage.setItem(FIRED_KEY, JSON.stringify(map));
  }

  private readFired(): Record<string, boolean> {
    try {
      return JSON.parse(localStorage.getItem(FIRED_KEY) ?? '{}') as Record<string, boolean>;
    } catch {
      return {};
    }
  }

  private key(medicineId: number, date: string): string {
    return `${medicineId}@${date}`;
  }
}