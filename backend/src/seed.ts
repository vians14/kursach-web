// Загрузка .env до импорта модулей (JwtModule читает секрет при создании)
import './load-env';

import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { AppModule } from './app.module';
import { DatabaseService } from './database/database.service';
import { MedicineRecord, IntakeRecord, UserRecord } from './database/db-schema';

/**
 * Наполнение JSON-базы демонстрационными данными.
 * Запуск: npm run seed
 * Демо-доступ: demo@medkit.ru / demo123
 */
async function seed(): Promise<void> {
  const logger = new Logger('Seed');
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['warn', 'error'] });
  const db = app.get(DatabaseService);

  const email = 'demo@medkit.ru';
  let user = db.db.users.find((u) => u.email === email);

  if (!user) {
    user = {
      id: db.nextId('users'),
      email,
      name: 'Демо-пользователь',
      passwordHash: await bcrypt.hash('demo123', 10),
      role: 'admin',
      createdAt: new Date().toISOString(),
    } satisfies UserRecord;
    db.db.users.push(user);
    logger.log(`Создан пользователь ${email} (роль admin)`);
  } else if (user.role !== 'admin') {
    user.role = 'admin';
    logger.log('Демо-пользователю выдана роль admin');
  }

  const existing = db.db.medicines.filter((m) => m.userId === user!.id);
  if (existing.length > 0) {
    db.save();
    logger.log('Лекарства уже есть, наполнение пропущено');
    await app.close();
    return;
  }

  const today = new Date();
  const iso = (days: number): string => {
    const d = new Date(today.getTime() + days * 86_400_000);
    return d.toISOString().slice(0, 10);
  };
  const now = new Date().toISOString();

  const rows: Array<[string, string, string, string, number, string, string, string]> = [
    ['Парацетамол', 'analgesic', 'таблетки', '500 мг', 12, iso(-12), 'Просрочен — выбросить', ''],
    ['Ибупрофен', 'analgesic', 'таблетки', '200 мг', 8, iso(5), 'Истекает на этой неделе', '08:00'],
    ['Витамин D3', 'vitamins', 'капсулы', '2000 МЕ', 60, iso(400), 'Принимать после еды', '09:00'],
    ['Амоксициллин', 'antibiotics', 'капсулы', '250 мг', 16, iso(18), 'Назначение врача', '12:00'],
    ['Хлоргексидин', 'antiseptics', 'спрей', '0,05%', 2, iso(90), 'Для обработки ран', ''],
    ['Аспирин', 'cardio', 'таблетки', '100 мг', 20, iso(14), 'Истекает через две недели', ''],
    ['Лоратадин', 'antiallergic', 'таблетки', '10 мг', 10, iso(200), 'От аллергии', ''],
    ['Мезим', 'gastro', 'таблетки', '25 ЕД', 0, iso(240), 'Закончился — купить', ''],
  ];

  const medicines: MedicineRecord[] = rows.map(
    ([name, categorySlug, form, dosage, quantity, expiryDate, notes, reminderTime]) => ({
      id: db.nextId('medicines'),
      userId: user!.id,
      name,
      categorySlug,
      form,
      dosage,
      quantity,
      expiryDate,
      notes,
      reminderTime,
      createdAt: now,
      updatedAt: now,
    })
  );
  db.db.medicines.push(...medicines);

  const intakes: IntakeRecord[] = [
    [medicines[1], 1, '1 таблетка', 'Утром'],
    [medicines[2], 2, '1 капсула', ''],
    [medicines[3], 3, '1 капсула', 'Курс 5 дней'],
  ].map(([med, daysAgo, dose, note]) => ({
    id: db.nextId('intakes'),
    userId: user!.id,
    medicineId: (med as MedicineRecord).id,
    takenAt: new Date(today.getTime() - (daysAgo as number) * 86_400_000).toISOString(),
    dose: dose as string,
    note: note as string,
  }));
  db.db.intakes.push(...intakes);

  db.save();
  logger.log(`Добавлено ${medicines.length} лекарств и ${intakes.length} записей истории`);
  logger.log('Seed готов. Вход: demo@medkit.ru / demo123');

  await app.close();
}

void seed();