import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { MedicineService } from '../../../../core/services/medicine.service';
import { IntakeService } from '../../../../core/services/intake.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ToastService } from '../../../../core/services/toast.service';
import { DEFAULT_FILTERS, type Medicine } from '../../../../core/models/medicine.model';
import type { Intake } from '../../../../core/models/intake.model';
import { daysLeft, expiryStatus, formatDateRu } from '../../../../core/utils/expiry.util';
import { DateRuPipe } from '../../../../shared/pipes/date-ru.pipe';

interface Stat {
  label: string;
  value: number;
  tone: 'red' | 'amber' | 'green' | 'neutral';
  hint: string;
}

/** Обзорный экран кабинета: статистика и ближайшие сроки */
@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DateRuPipe, DatePipe],
  template: `
    <div class="page-head">
      <div>
        <h1>Обзор</h1>
        <p class="page-head__lead">
          Сводка по аптечке на {{ today | dateRu }}
        </p>
      </div>
      <a class="btn btn--primary" routerLink="/app/medicines/new">+ Добавить лекарство</a>
    </div>

    @if (loading()) {
      <p class="muted">Загружаем данные…</p>
    } @else {
      <section class="stats">
        @for (stat of stats(); track stat.label) {
          <div class="stat" [class]="'stat stat--' + stat.tone">
            <span class="stat__value">{{ stat.value }}</span>
            <span class="stat__label">{{ stat.label }}</span>
            <span class="stat__hint">{{ stat.hint }}</span>
          </div>
        }
      </section>

      <div class="dashboard-grid">
        <section class="panel">
          <header class="panel__head">
            <h2>Требуют внимания</h2>
            <a class="link" routerLink="/app/medicines">Весь каталог →</a>
          </header>

          @if (attention().length === 0) {
            <p class="empty">Просроченных и истекающих лекарств нет. Отлично!</p>
          } @else {
            <ul class="attention-list">
              @for (med of attention(); track med.id) {
                <li class="attention-row" [class]="'attention-row ' + rowClass(med)">
                  <div class="attention-row__main">
                    <strong>{{ med.name }}</strong>
                    <span class="muted">
                      {{ med.form }}
                      @if (med.dosage) {
                        · {{ med.dosage }}
                      }
                    </span>
                  </div>
                  <div class="attention-row__side">
                    <span class="attention-row__date">{{ med.expiryDate | dateRu }}</span>
                    <span class="pill" [class]="'pill ' + pillClass(med)">{{ rowLabel(med) }}</span>
                  </div>
                </li>
              }
            </ul>
          }
        </section>

        <section class="panel">
          <header class="panel__head">
            <h2>Последние приёмы</h2>
            <a class="link" routerLink="/app/history">Вся история →</a>
          </header>

          @if (recentIntakes().length === 0) {
            <p class="empty">Пока нет записей. Отметьте приём на карточке лекарства.</p>
          } @else {
            <ul class="intake-list">
              @for (item of recentIntakes(); track item.id) {
                <li class="intake-row">
                  <div>
                    <strong>{{ item.medicineName || 'Лекарство удалено' }}</strong>
                    <span class="muted">{{ item.dose || 'доза не указана' }}</span>
                  </div>
                  <time class="muted">{{ item.takenAt | date: 'dd.MM.yyyy HH:mm' }}</time>
                </li>
              }
            </ul>
          }
        </section>
      </div>

      <section class="panel panel--reminder">
        <header class="panel__head">
          <h2>Напоминания о приёме</h2>
        </header>
        <p class="muted">
          Включите напоминания — и приложение подскажет, когда пора принять
          лекарство, для которого указано время приёма.
        </p>
        <div class="panel__row">
          @switch (notificationState()) {
            @case ('unsupported') {
              <span class="pill pill--neutral">Этот браузер не поддерживает напоминания</span>
            }
            @case ('granted') {
              <span class="pill pill--green">Напоминания включены</span>
            }
            @case ('denied') {
              <span class="pill pill--amber">
                Напоминания отключены — включите их в настройках браузера
              </span>
            }
            @default {
              <button class="btn btn--primary btn--sm" type="button" (click)="enableNotifications()">
                Включить напоминания
              </button>
            }
          }
        </div>
      </section>
    }
  `,
})
export class DashboardComponent {
  private readonly medicineService = inject(MedicineService);
  private readonly intakeService = inject(IntakeService);
  private readonly notifications = inject(NotificationService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);

  protected readonly today = (() => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
  })();
  protected readonly loading = signal(true);
  protected readonly medicines = signal<Medicine[]>([]);
  protected readonly recentIntakes = signal<Intake[]>([]);
  protected readonly notificationState = this.notifications.permission;

  protected readonly stats = computed<Stat[]>(() => {
    const items = this.medicines();
    const expired = items.filter((m) => expiryStatus(m.expiryDate) === 'expired').length;
    const soon = items.filter((m) => expiryStatus(m.expiryDate) === 'soon').length;
    const ok = items.filter((m) => expiryStatus(m.expiryDate) === 'ok').length;
    const empty = items.filter((m) => m.quantity === 0).length;

    return [
      { label: 'Всего лекарств', value: items.length, tone: 'neutral', hint: 'в аптечке' },
      { label: 'Просрочено', value: expired, tone: 'red', hint: 'нужно утилизировать' },
      { label: 'Истекает', value: soon, tone: 'amber', hint: 'в течение 30 дней' },
      { label: 'Закончилось', value: empty, tone: 'amber', hint: 'пора купить' },
      { label: 'В порядке', value: ok, tone: 'neutral', hint: 'срок в запасе' },
    ];
  });

  protected readonly attention = computed(() =>
    this.medicines()
      .filter((m) => daysLeft(m.expiryDate) <= 30)
      .sort((a, b) => daysLeft(a.expiryDate) - daysLeft(b.expiryDate))
      .slice(0, 6)
  );

  constructor() {
    forkJoin({
      medicines: this.medicineService.list(DEFAULT_FILTERS),
      intakes: this.intakeService.list(),
    }).subscribe({
      next: ({ medicines, intakes }) => {
        this.medicines.set(medicines);
        this.recentIntakes.set(intakes.slice(0, 5));
        this.loading.set(false);
        this.notifications.start(medicines);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('Не удалось загрузить данные');
      },
    });
  }

  protected async enableNotifications(): Promise<void> {
    const result = await this.notifications.requestPermission();
    if (result === 'granted') {
      this.toast.success('Уведомления включены');
    } else if (result === 'denied') {
      this.toast.error('Браузер запретил уведомления');
    }
  }

  protected rowClass(med: Medicine): string {
    const status = expiryStatus(med.expiryDate);
    return status === 'expired' ? 'is-expired' : status === 'soon' ? 'is-soon' : 'is-ok';
  }

  protected pillClass(med: Medicine): string {
    const status = expiryStatus(med.expiryDate);
    return status === 'expired' ? 'pill--red' : status === 'soon' ? 'pill--amber' : 'pill--green';
  }

  protected rowLabel(med: Medicine): string {
    const left = daysLeft(med.expiryDate);
    if (left < 0) return `просрочено на ${Math.abs(left)} дн.`;
    if (left === 0) return 'истекает сегодня';
    return `осталось ${left} дн.`;
  }
}