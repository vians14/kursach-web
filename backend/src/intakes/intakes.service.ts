import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { IntakeRecord } from '../database/db-schema';
import { IntakeDto } from '../medicines/dto/medicine.dto';

export interface IntakeResponse {
  id: number;
  medicineId: number | null;
  medicineName: string | null;
  takenAt: string;
  dose: string;
  note: string;
}

/** Личная история приёма: создание, чтение, удаление */
@Injectable()
export class IntakesService {
  constructor(private readonly database: DatabaseService) {}

  list(userId: number): IntakeResponse[] {
    return this.database.db.intakes
      .filter((i) => i.userId === userId)
      .sort((a, b) => b.takenAt.localeCompare(a.takenAt))
      .map((i) => this.toResponse(i));
  }

  create(userId: number, dto: IntakeDto): IntakeResponse {
    const medicine = this.database.db.medicines.find(
      (m) => m.id === dto.medicineId && m.userId === userId
    );
    if (!medicine) throw new NotFoundException('Лекарство не найдено');

    const takenAt = dto.takenAt ?? new Date().toISOString();
    if (Number.isNaN(new Date(takenAt).getTime())) {
      throw new BadRequestException('Некорректная дата приёма');
    }

    const record: IntakeRecord = {
      id: this.database.nextId('intakes'),
      userId,
      medicineId: medicine.id,
      takenAt,
      dose: dto.dose ?? '',
      note: dto.note ?? '',
    };

    this.database.db.intakes.push(record);
    this.database.save();
    return this.toResponse(record);
  }

  remove(userId: number, id: number): void {
    const record = this.database.db.intakes.find(
      (i) => i.id === id && i.userId === userId
    );
    if (!record) throw new NotFoundException('Запись не найдена');

    this.database.db.intakes = this.database.db.intakes.filter((i) => i.id !== id);
    this.database.save();
  }

  private toResponse(record: IntakeRecord): IntakeResponse {
    const medicine = record.medicineId
      ? this.database.db.medicines.find((m) => m.id === record.medicineId)
      : undefined;

    return {
      id: record.id,
      medicineId: record.medicineId,
      medicineName: medicine?.name ?? null,
      takenAt: record.takenAt,
      dose: record.dose,
      note: record.note,
    };
  }
}