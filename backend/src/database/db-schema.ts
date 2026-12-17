/**
 * Интерфейсы сущностей JSON-базы.
 * Структура файла db.json описана в DatabaseService.
 */

export type UserRole = 'admin' | 'user';

export interface UserRecord {
  id: number;
  email: string;
  name: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
}

export interface CategoryRecord {
  slug: string;
  name: string;
  color: string;
}

export interface MedicineRecord {
  id: number;
  userId: number;
  name: string;
  categorySlug: string;
  form: string;
  dosage: string;
  quantity: number;
  /** ISO-дата YYYY-MM-DD */
  expiryDate: string;
  notes: string;
  /** 'HH:MM' или пустая строка */
  reminderTime: string;
  createdAt: string;
  updatedAt: string;
}

export interface IntakeRecord {
  id: number;
  userId: number;
  medicineId: number | null;
  /** ISO datetime */
  takenAt: string;
  dose: string;
  note: string;
}

/** Полный снимок базы — это и есть содержимое db.json */
export interface DbSchema {
  meta: { version: number; updatedAt: string };
  counters: Record<string, number>;
  users: UserRecord[];
  categories: CategoryRecord[];
  medicines: MedicineRecord[];
  intakes: IntakeRecord[];
}
