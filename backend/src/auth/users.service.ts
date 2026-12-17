import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { DatabaseService } from '../database/database.service';
import { UserRecord, UserRole } from '../database/db-schema';
import { TokenService } from './token.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

export interface PublicUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

function toPublic(user: UserRecord): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    createdAt: user.createdAt,
  };
}

/**
 * Вся логика пользователей: регистрация, вход, профиль.
 * Пароли хранятся только в виде bcrypt-хеша, наружу никогда не отдаются.
 */
@Injectable()
export class UsersService {
  constructor(
    private readonly database: DatabaseService,
    private readonly tokens: TokenService
  ) {}

  async register(dto: RegisterDto): Promise<{ user: PublicUser; token: string }> {
    const email = dto.email.trim().toLowerCase();

    if (this.database.db.users.some((u) => u.email === email)) {
      throw new ConflictException('Пользователь с таким e-mail уже зарегистрирован');
    }

    const user: UserRecord = {
      id: this.database.nextId('users'),
      email,
      name: dto.name.trim(),
      passwordHash: await bcrypt.hash(dto.password, 10),
      // Первый зарегистрированный пользователь становится администратором
      role: this.database.db.users.length === 0 ? 'admin' : 'user',
      createdAt: new Date().toISOString(),
    };

    this.database.db.users.push(user);
    this.database.save();

    const publicUser = toPublic(user);
    return { user: publicUser, token: this.tokens.sign(publicUser) };
  }

  async login(dto: LoginDto): Promise<{ user: PublicUser; token: string }> {
    const email = dto.email.trim().toLowerCase();
    const user = this.database.db.users.find((u) => u.email === email);

    const passwordOk = user ? await bcrypt.compare(dto.password, user.passwordHash) : false;
    if (!user || !passwordOk) {
      throw new UnauthorizedException('Неверный e-mail или пароль');
    }

    const publicUser = toPublic(user);
    return { user: publicUser, token: this.tokens.sign(publicUser) };
  }

  getById(id: number): PublicUser {
    const user = this.database.db.users.find((u) => u.id === id);
    if (!user) throw new NotFoundException('Пользователь не найден');
    return toPublic(user);
  }

  updateProfile(id: number, name: string): PublicUser {
    const user = this.database.db.users.find((u) => u.id === id);
    if (!user) throw new NotFoundException('Пользователь не найден');

    const trimmed = name.trim();
    if (trimmed.length < 2) {
      throw new BadRequestException('Имя должно содержать минимум 2 символа');
    }

    user.name = trimmed;
    this.database.save();
    return toPublic(user);
  }
}