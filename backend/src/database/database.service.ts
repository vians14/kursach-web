import { Injectable, OnModuleInit } from '@nestjs/common';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DbSchema } from './db-schema';

const SEED_CATEGORIES = [
  { slug: 'analgesic', name: 'Обезболивающие', color: '#ef4444' },
  { slug: 'vitamins', name: 'Витамины', color: '#22c55e' },
  { slug: 'antibiotics', name: 'Антибиотики', color: '#8b5cf6' },
  { slug: 'antiseptics', name: 'Антисептики', color: '#0ea5e9' },
  { slug: 'cardio', name: 'Сердечные', color: '#f97316' },
  { slug: 'gastro', name: 'Желудочно-кишечные', color: '#eab308' },
  { slug: 'antiallergic', name: 'Противоаллергические', color: '#14b8a6' },
  { slug: 'other', name: 'Прочее', color: '#64748b' },
];

/**
 * JSON-хранилище вместо SQL-базы.
 *
 * Файл db.json загружается в память один раз при старте сервера, дальше
 * чтение идёт из памяти, а запись — через save(): сериализация в JSON и
 * атомарная замена файла (запись во временный файл + rename), чтобы база
 * не побилась при обрыве питания.
 *
 * Это подходит для курсового проекта и небольшого личного приложения:
 * нет внешних серверов БД, бэкап — копия одного файла.
 */
@Injectable()
export class DatabaseService implements OnModuleInit {
  private data!: DbSchema;
  private readonly filePath = resolve(
    process.cwd(),
    process.env.DB_FILE ?? './data/db.json'
  );

  onModuleInit(): void {
    this.load();
  }

  /** Путь к файлу базы — для логов и отладки */
  get path(): string {
    return this.filePath;
  }

  /** Доступ к данным только на чтение (для сервисов) */
  get db(): DbSchema {
    return this.data;
  }

  /** Сохранить текущее состояние на диск */
  save(): void {
    this.data.meta.updatedAt = new Date().toISOString();
    const tmpPath = `${this.filePath}.tmp`;
    writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf-8');
    renameSync(tmpPath, this.filePath);
  }

  /** Следующий id для коллекции (users, medicines, intakes) */
  nextId(collection: 'users' | 'medicines' | 'intakes'): number {
    const next = (this.data.counters[collection] ?? 0) + 1;
    this.data.counters[collection] = next;
    return next;
  }

  private load(): void {
    mkdirSync(dirname(this.filePath), { recursive: true });

    if (existsSync(this.filePath)) {
      const raw = readFileSync(this.filePath, 'utf-8');
      this.data = JSON.parse(raw) as DbSchema;
      this.ensureShape();
    } else {
      this.data = this.emptyDb();
      this.save();
    }

    // Справочник категорий общий для всех — гарантируем его наличие
    let categoriesChanged = false;
    for (const cat of SEED_CATEGORIES) {
      if (!this.data.categories.some((c) => c.slug === cat.slug)) {
        this.data.categories.push({ ...cat });
        categoriesChanged = true;
      }
    }
    if (categoriesChanged) this.save();
  }

  private emptyDb(): DbSchema {
    return {
      meta: { version: 1, updatedAt: new Date().toISOString() },
      counters: { users: 0, medicines: 0, intakes: 0 },
      users: [],
      categories: [],
      medicines: [],
      intakes: [],
    };
  }

  /** Защита от старого/неполного файла: добиваем отсутствующие поля */
  private ensureShape(): void {
    const d = this.data as Partial<DbSchema>;
    d.meta ??= { version: 1, updatedAt: new Date().toISOString() };
    d.counters ??= { users: 0, medicines: 0, intakes: 0 };
    for (const key of ['users', 'categories', 'medicines', 'intakes'] as const) {
      if (!Array.isArray(d[key])) {
        (d as Record<string, unknown>)[key] = [];
      }
    }

    // Миграция: у старых пользователей не было роли. Первому (демо) даём admin.
    let changed = false;
    for (const user of d.users!) {
      if (!user.role) {
        user.role = user.id === 1 ? 'admin' : 'user';
        changed = true;
      }
    }
    this.data = d as DbSchema;
    if (changed) this.save();
  }
}
