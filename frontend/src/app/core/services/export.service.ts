import { Injectable, inject } from '@angular/core';
import type { Medicine } from '../models/medicine.model';
import { daysLeft } from '../utils/expiry.util';
import { CategoryService } from './category.service';

export interface ExportOptions {
  /** Включать лекарства, которых не осталось (quantity = 0) */
  includeEmpty: boolean;
  /** Включать просроченные (обычно наоборот — их надо заменить) */
  includeExpired: boolean;
  /** Подписывать категорию в строке */
  withCategory: boolean;
}

const DEFAULT_OPTIONS: ExportOptions = {
  includeEmpty: true,
  includeExpired: true,
  withCategory: true,
};

/**
 * Экспорт списка для похода в аптеку.
 * Умеет: текстовый файл, CSV (Excel), копирование в буфер и печать.
 */
@Injectable({ providedIn: 'root' })
export class ExportService {
  private readonly categories = inject(CategoryService);

  /** Формирует человекочитаемый текст «что купить» */
  buildText(medicines: Medicine[], options: Partial<ExportOptions> = {}): string {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    const items = this.filterForShopping(medicines, opts);

    const lines: string[] = [];
    lines.push('СПИСОК ДЛЯ АПТЕКИ');
    lines.push(`Дата: ${new Date().toLocaleDateString('ru-RU')}`);
    lines.push(`Позиций: ${items.length}`);
    lines.push('');

    items.forEach((med, index) => {
      const category = opts.withCategory ? ` [${this.categories.nameFor(med.categorySlug)}]` : '';
      lines.push(
        `${index + 1}. ${med.name}${category} — ${med.form}, ${med.dosage || 'дозировка не указана'}`
      );
      lines.push(`   Причина: ${this.reason(med)}`);
    });

    lines.push('');
    lines.push('--- Проверьте наличие и сравните цены ---');
    return lines.join('\n');
  }

  /** CSV для Excel: разделитель «;», BOM для корректной кириллицы */
  buildCsv(medicines: Medicine[], options: Partial<ExportOptions> = {}): string {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    const items = this.filterForShopping(medicines, opts);

    const rows = [['Наименование', 'Категория', 'Форма', 'Дозировка', 'Остаток', 'Годен до']];
    for (const med of items) {
      rows.push([
        med.name,
        this.categories.nameFor(med.categorySlug),
        med.form,
        med.dosage,
        String(med.quantity),
        med.expiryDate,
      ]);
    }

    const escaped = rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(';'));
    return `\uFEFF${escaped.join('\r\n')}`;
  }

  /** Скачивание файла через Blob — работает без сервера */
  download(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  /** Копирование в буфер обмена (с фолбэком для http-контекста на IP) */
  async copy(text: string): Promise<boolean> {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(area);
      return ok;
    } catch {
      return false;
    }
  }

  /** Открывает окно печати с готовым списком */
  print(medicines: Medicine[], options: Partial<ExportOptions> = {}): void {
    const text = this.buildText(medicines, options);
    const win = window.open('', '_blank', 'width=700,height=900');
    if (!win) return;
    win.document.write(
      `<html lang="ru"><head><meta charset="utf-8"><title>Список для аптеки</title>
       <style>body{font:14px/1.6 -apple-system,Segoe UI,Roboto,sans-serif;padding:32px;white-space:pre-wrap}</style>
       </head><body>${this.escapeHtml(text)}</body></html>`
    );
    win.document.close();
    win.focus();
    win.print();
  }

  /** Какие позиции попадают в список покупок */
  filterForShopping(medicines: Medicine[], options: Partial<ExportOptions> = {}): Medicine[] {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    return medicines.filter((med) => {
      const expired = daysLeft(med.expiryDate) < 0;
      if (expired && !opts.includeExpired) return false;
      if (med.quantity <= 0 && !opts.includeEmpty && !expired) return false;
      // В список покупок попадает то, что кончилось, просрочено или скоро истечёт
      return med.quantity <= 0 || expired || daysLeft(med.expiryDate) <= 30;
    });
  }

  private reason(med: Medicine): string {
    const left = daysLeft(med.expiryDate);
    if (left < 0) return `просрочено ${Math.abs(left)} дн. назад — заменить`;
    if (med.quantity <= 0) return 'закончилось';
    if (left <= 30) return `истекает через ${left} дн. — нужен запас`;
    return 'заканчивается';
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}