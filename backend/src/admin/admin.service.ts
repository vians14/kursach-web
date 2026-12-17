import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { DatabaseService } from '../database/database.service';
import { UserRecord } from '../database/db-schema';
import { AdminCreateUserDto, CategoryDto } from './dto/admin.dto';

export interface AdminUserResponse {
  id: number;
  email: string;
  name: string;
  role: 'admin' | 'user';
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

function daysLeft(isoDate: string): number {
  const expiry = new Date(`${isoDate}T00:00:00`);
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((expiry.getTime() - start.getTime()) / 86_400_000);
}

/**
 * Логика административной панели: пользователи, статистика, справочник категорий.
 * Доступ к этим методам закрыт AdminGuard в контроллере.
 */
@Injectable()
export class AdminService {
  constructor(private readonly database: DatabaseService) {}

  // ----------------------------- Пользователи -----------------------------

  listUsers(search?: string): AdminUserResponse[] {
    const needle = search?.trim().toLowerCase();

    return this.database.db.users
      .filter((u) => !needle || u.email.toLowerCase().includes(needle) || u.name.toLowerCase().includes(needle))
      .map((u) => this.toAdminUser(u))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  createUser(dto: AdminCreateUserDto): AdminUserResponse {
    const email = dto.email.trim().toLowerCase();

    if (this.database.db.users.some((u) => u.email === email)) {
      throw new ConflictException('Пользователь с таким e-mail уже существует');
    }

    const user: UserRecord = {
      id: this.database.nextId('users'),
      email,
      name: dto.name.trim(),
      passwordHash: bcrypt.hashSync(dto.password, 10),
      role: dto.role ?? 'user',
      createdAt: new Date().toISOString(),
    };

    this.database.db.users.push(user);
    this.database.save();
    return this.toAdminUser(user);
  }

  updateRole(targetId: number, role: 'admin' | 'user', currentAdminId: number): AdminUserResponse {
    const user = this.findUser(targetId);

    // Нельзя снять права с самого себя — иначе можно остаться без админа
    if (user.id === currentAdminId && role !== 'admin') {
      throw new BadRequestException('Нельзя снять права администратора с самого себя');
    }

    // Последнего администратора тоже нельзя разжаловать
    if (role === 'user') {
      const admins = this.database.db.users.filter((u) => u.role === 'admin');
      if (admins.length <= 1) {
        throw new BadRequestException('В системе должен остаться хотя бы один администратор');
      }
    }

    user.role = role;
    this.database.save();
    return this.toAdminUser(user);
  }

  removeUser(targetId: number, currentAdminId: number): void {
    const user = this.findUser(targetId);

    if (user.id === currentAdminId) {
      throw new BadRequestException('Нельзя удалить собственную учётную запись');
    }

    if (user.role === 'admin') {
      const admins = this.database.db.users.filter((u) => u.role === 'admin');
      if (admins.length <= 1) {
        throw new BadRequestException('В системе должен остаться хотя бы один администратор');
      }
    }

    this.database.db.users = this.database.db.users.filter((u) => u.id !== user.id);
    // Каскад: удаляем аптечку и историю приёма этого пользователя
    this.database.db.medicines = this.database.db.medicines.filter((m) => m.userId !== user.id);
    this.database.db.intakes = this.database.db.intakes.filter((i) => i.userId !== user.id);
    this.database.save();
  }

  // ------------------------------ Статистика ------------------------------

  stats(): AdminStats {
    const { users, medicines, intakes, categories } = this.database.db;

    return {
      users: users.length,
      admins: users.filter((u) => u.role === 'admin').length,
      medicines: medicines.length,
      intakes: intakes.length,
      categories: categories.length,
      expiringSoon: medicines.filter((m) => {
        const left = daysLeft(m.expiryDate);
        return left >= 0 && left <= 30;
      }).length,
      expired: medicines.filter((m) => daysLeft(m.expiryDate) < 0).length,
    };
  }

  // ------------------------------ Категории -------------------------------

  /** Категории вместе с количеством лекарств — для админской таблицы */
  listCategories(): Array<{ slug: string; name: string; color: string; usedCount: number }> {
    return this.database.db.categories.map((c) => ({
      ...c,
      usedCount: this.database.db.medicines.filter((m) => m.categorySlug === c.slug).length,
    }));
  }

  createCategory(dto: CategoryDto) {
    const slug = dto.slug.trim().toLowerCase();

    if (!/^[a-z0-9-]+$/.test(slug)) {
      throw new BadRequestException('Slug: только латинские буквы, цифры и дефис');
    }
    if (this.database.db.categories.some((c) => c.slug === slug)) {
      throw new ConflictException('Категория с таким slug уже существует');
    }

    const category = { slug, name: dto.name.trim(), color: dto.color ?? '#64748b' };
    this.database.db.categories.push(category);
    this.database.save();
    return category;
  }

  updateCategory(slug: string, dto: CategoryDto) {
    const category = this.database.db.categories.find((c) => c.slug === slug);
    if (!category) throw new NotFoundException('Категория не найдена');

    // Slug менять нельзя: на него ссылаются лекарства
    category.name = dto.name.trim();
    if (dto.color) category.color = dto.color;
    this.database.save();
    return category;
  }

  removeCategory(slug: string): void {
    const category = this.database.db.categories.find((c) => c.slug === slug);
    if (!category) throw new NotFoundException('Категория не найдена');

    const used = this.database.db.medicines.filter((m) => m.categorySlug === slug).length;
    if (used > 0) {
      throw new BadRequestException(
        `Категорию нельзя удалить: в ней ${used} лекарств. Сначала перенесите их.`
      );
    }

    this.database.db.categories = this.database.db.categories.filter((c) => c.slug !== slug);
    this.database.save();
  }

  // -------------------------------- Утилиты -------------------------------

  private findUser(id: number): UserRecord {
    const user = this.database.db.users.find((u) => u.id === id);
    if (!user) throw new NotFoundException('Пользователь не найден');
    return user;
  }

  private toAdminUser(user: UserRecord): AdminUserResponse {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      createdAt: user.createdAt,
      medicinesCount: this.database.db.medicines.filter((m) => m.userId === user.id).length,
      intakesCount: this.database.db.intakes.filter((i) => i.userId === user.id).length,
    };
  }
}