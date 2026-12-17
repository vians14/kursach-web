import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Min,
  MinLength,
} from 'class-validator';

export const MEDICINE_FORMS = [
  'таблетки',
  'капсулы',
  'сироп',
  'капли',
  'спрей',
  'мазь',
  'порошок',
  'инъекция',
] as const;

/** DTO создания и обновления лекарства — одна форма на оба действия */
export class MedicineDto {
  @IsString({ message: 'Название обязательно' })
  @MinLength(2, { message: 'Название: минимум 2 символа' })
  name!: string;

  @IsString({ message: 'Не выбрана категория' })
  categorySlug!: string;

  @IsOptional()
  @IsIn(MEDICINE_FORMS as unknown as string[], { message: 'Недопустимая лекарственная форма' })
  form?: string;

  @IsOptional()
  @IsString()
  dosage?: string;

  @IsInt({ message: 'Количество должно быть целым числом' })
  @Min(0, { message: 'Количество не может быть отрицательным' })
  quantity!: number;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Дата годности должна быть в формате YYYY-MM-DD' })
  expiryDate!: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  reminderTime?: string;
}

/** DTO записи о приёме лекарства */
export class IntakeDto {
  @IsInt({ message: 'Не выбрано лекарство' })
  medicineId!: number;

  @IsOptional()
  @IsString()
  takenAt?: string;

  @IsOptional()
  @IsString()
  dose?: string;

  @IsOptional()
  @IsString()
  note?: string;
}