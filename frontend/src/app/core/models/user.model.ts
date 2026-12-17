/** Роль пользователя: администратор видит панель управления */
export type UserRole = 'admin' | 'user';

/** Пользователь системы (то, что отдаёт backend, без хеша пароля) */
export interface User {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

/** Ответ /api/auth/login и /api/auth/register */
export interface AuthResponse {
  user: User;
  token: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload extends LoginPayload {
  name: string;
}

/** Строка таблицы пользователей в админке */
export interface AdminUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
  medicinesCount: number;
  intakesCount: number;
}

export interface AdminStats {
  users: number;
  admins: number;
  medicines: number;
  intakes: number;
  categories: number;
  expiringSoon: number;
  expired: number;
}