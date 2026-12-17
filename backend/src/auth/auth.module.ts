import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { UsersService } from './users.service';
import { TokenService } from './token.service';
import { JwtAuthGuard } from './jwt-auth.guard';

/**
 * Модуль авторизации и пользователей.
 * Секрет JWT берётся из окружения; в dev допускается значение по умолчанию.
 */
@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
    }),
  ],
  controllers: [AuthController],
  providers: [UsersService, TokenService, JwtAuthGuard],
  exports: [JwtModule, JwtAuthGuard],
})
export class AuthModule {}