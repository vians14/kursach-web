import { Controller, Get, UseGuards } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

/** Справочник категорий — общий для всех пользователей, но доступен после входа */
@Controller('categories')
@UseGuards(JwtAuthGuard)
export class CategoriesController {
  constructor(private readonly database: DatabaseService) {}

  @Get()
  list() {
    return this.database.db.categories;
  }
}