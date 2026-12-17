import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { MedicineRecord } from '../database/db-schema';
import { MedicineDto } from './dto/medicine.dto';
import { expiryStatus } from './expiry.util';

export interface MedicineResponse {
  id: number;
  name: string;
  categorySlug: string;
  form: string;
  dosage: string;
  quantity: number;
  expiryDate: string;
  notes: string;
  reminderTime: string;
  createdAt: string;
  updatedAt: string;
}

export interface ListQuery {
  category?: string;
  status?: string;
  search?: string;
  sort?: string;
}

function toResponse(m: MedicineRecord): MedicineResponse {
  return {
    id: m.id,
    name: m.name,
    categorySlug: m.categorySlug,
    form: m.form,
    dosage: m.dosage,
    quantity: m.quantity,
    expiryDate: m.expiryDate,
    notes: m.notes,
    reminderTime: m.reminderTime,
    createdAt: m.createdAt,
    updatedAt: m.updatedAt,
  };
}

/**
 * CRUD лекарств. Каждый метод получает userId и физически не может
 * вернуть или изменить чужую запись.
 */
@Injectable()
export class MedicinesService {
  constructor(private readonly database: DatabaseService) {}

  list(userId: number, query: ListQuery): MedicineResponse[] {
    let rows = this.database.db.medicines.filter((m) => m.userId === userId);

    if (query.category) {
      rows = rows.filter((m) => m.categorySlug === query.category);
    }

    if (query.search?.trim()) {
      const needle = query.search.trim().toLowerCase();
      rows = rows.filter(
        (m) =>
          m.name.toLowerCase().includes(needle) || m.notes.toLowerCase().includes(needle)
      );
    }

    if (query.status) {
      rows = rows.filter((m) => expiryStatus(m.expiryDate) === query.status);
    }

    return this.sort(rows, query.sort).map(toResponse);
  }

  getById(userId: number, id: number): MedicineResponse {
    return toResponse(this.findOwned(userId, id));
  }

  create(userId: number, dto: MedicineDto): MedicineResponse {
    this.assertCategoryExists(dto.categorySlug);

    const now = new Date().toISOString();
    const record: MedicineRecord = {
      id: this.database.nextId('medicines'),
      userId,
      name: dto.name.trim(),
      categorySlug: dto.categorySlug,
      form: dto.form ?? 'таблетки',
      dosage: dto.dosage ?? '',
      quantity: dto.quantity,
      expiryDate: dto.expiryDate,
      notes: dto.notes ?? '',
      reminderTime: dto.reminderTime ?? '',
      createdAt: now,
      updatedAt: now,
    };

    this.database.db.medicines.push(record);
    this.database.save();
    return toResponse(record);
  }

  update(userId: number, id: number, dto: MedicineDto): MedicineResponse {
    const record = this.findOwned(userId, id);
    this.assertCategoryExists(dto.categorySlug);

    record.name = dto.name.trim();
    record.categorySlug = dto.categorySlug;
    record.form = dto.form ?? record.form;
    record.dosage = dto.dosage ?? '';
    record.quantity = dto.quantity;
    record.expiryDate = dto.expiryDate;
    record.notes = dto.notes ?? '';
    record.reminderTime = dto.reminderTime ?? '';
    record.updatedAt = new Date().toISOString();

    this.database.save();
    return toResponse(record);
  }

  remove(userId: number, id: number): void {
    const record = this.findOwned(userId, id);
    this.database.db.medicines = this.database.db.medicines.filter(
      (m) => m.id !== record.id
    );
    // История приёма остаётся, но теряет ссылку на лекарство
    for (const intake of this.database.db.intakes) {
      if (intake.medicineId === record.id) intake.medicineId = null;
    }
    this.database.save();
  }

  /** Найти запись, принадлежащую пользователю, или 404 */
  private findOwned(userId: number, id: number): MedicineRecord {
    const record = this.database.db.medicines.find(
      (m) => m.id === id && m.userId === userId
    );
    if (!record) throw new NotFoundException('Лекарство не найдено');
    return record;
  }

  private assertCategoryExists(slug: string): void {
    if (!this.database.db.categories.some((c) => c.slug === slug)) {
      throw new BadRequestException('Неизвестная категория');
    }
  }

  private sort(rows: MedicineRecord[], sort = 'expiry'): MedicineRecord[] {
    const copy = [...rows];
    switch (sort) {
      case '-expiry':
        return copy.sort((a, b) => b.expiryDate.localeCompare(a.expiryDate));
      case 'name':
        return copy.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
      case '-name':
        return copy.sort((a, b) => b.name.localeCompare(a.name, 'ru'));
      case 'quantity':
        return copy.sort((a, b) => a.quantity - b.quantity);
      case '-quantity':
        return copy.sort((a, b) => b.quantity - a.quantity);
      case 'created':
        return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      case 'expiry':
      default:
        return copy.sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
    }
  }
}