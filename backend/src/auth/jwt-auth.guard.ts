import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { DatabaseService } from '../database/database.service';

export type UserRole = 'admin' | 'user';

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
}

export interface RequestWithUser extends Request {
  user?: AuthUser;
}

/**
 * Guard закрывает все маршруты, которым нужен авторизованный пользователь.
 * Если токена нет/он просрочен — NestJS сам вернёт 401.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<RequestWithUser>();
    const header = req.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Требуется авторизация');
    }

    try {
      const payload = this.jwt.verify<{ sub: number; email: string; name: string }>(token);
      req.user = {
        id: payload.sub,
        email: payload.email,
        name: payload.name,
        role: 'user',
      };
      return true;
    } catch {
      throw new UnauthorizedException('Токен недействителен или истёк');
    }
  }
}

/**
 * Guard только для администратора. Роль берётся из базы, а не из токена:
 * если права отозвали, старый токен всё равно не даст доступ к админке.
 * Ставится ПОСЛЕ JwtAuthGuard.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly database: DatabaseService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<RequestWithUser>();
    if (!req.user) throw new UnauthorizedException('Требуется авторизация');

    const user = this.database.db.users.find((u) => u.id === req.user!.id);
    if (!user) throw new UnauthorizedException('Пользователь не найден');

    req.user.role = user.role;
    if (user.role !== 'admin') {
      throw new ForbiddenException('Доступ только для администратора');
    }
    return true;
  }
}