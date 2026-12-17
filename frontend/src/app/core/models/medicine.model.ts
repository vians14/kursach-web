/** Статус срока годности — используется и в фильтрах, и в подсветке */
export type ExpiryStatus = 'expired' | 'soon' | 'ok';

/** Лекарственная форма — обычный union вместо enum (проще сериализуется в JSON) */
export type MedicineForm =
  | 'таблетки'
  | 'капсулы'
  | 'сироп'
  | 'капли'
  | 'спрей'
  | 'мазь'
  | 'порошок'
  | 'инъекция';

export const MEDICINE_FORMS: readonly MedicineForm[] = [
  'таблетки',
  'капсулы',
  'сироп',
  'капли',
  'спрей',
  'мазь',
  'порошок',
  'инъекция',
];

/** Карточка лекарства, как её отдаёт API */
export interface Medicine {
  id: number;
  name: string;
  categorySlug: string;
  form: MedicineForm;
  dosage: string;
  quantity: number;
  /** ISO-дата без времени: '2027-05-12' */
  expiryDate: string;
  notes: string;
  /** 'HH:MM' — время напоминания о приёме, пустая строка если напоминания нет */
  reminderTime: string;
  createdAt: string;
  updatedAt: string;
}

/** Тело запроса на создание/редактирование (без серверных полей) */
export type MedicinePayload = Omit<Medicine, 'id' | 'createdAt' | 'updatedAt'>;

/** Варианты сортировки: значение совпадает с параметром sort в API */
export type MedicineSort =
  | 'expiry'
  | '-expiry'
  | 'name'
  | '-name'
  | 'quantity'
  | '-quantity'
  | 'created';

/** Состояние панели фильтров — им управляет страница каталога */
export interface MedicineFilters {
  search: string;
  category: string;
  status: ExpiryStatus | '';
  sort: MedicineSort;
}

export const DEFAULT_FILTERS: MedicineFilters = {
  search: '',
  category: '',
  status: '',
  sort: 'expiry',
};