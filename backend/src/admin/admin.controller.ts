import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AdminGuard, AuthUser, JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AdminService } from './admin.service';
import { AdminCreateUserDto, CategoryDto, UpdateRoleDto } from './dto/admin.dto';

/**
 * Панель администратора. Все маршруты под /api/admin
 * и защищены двумя guard'ами: сначала проверка токена, потом проверка роли.
 */
@Controller('admin')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  /** Сводка для админки: количество пользователей, лекарств, сроков */
  @Get('stats')
  stats() {
    return this.admin.stats();
  }

  // ----------------------------- Пользователи -----------------------------

  @Get('users')
  listUsers(@Query('search') search?: string) {
    return this.admin.listUsers(search);
  }

  @Post('users')
  createUser(@Body() dto: AdminCreateUserDto) {
    return this.admin.createUser(dto);
  }

  @Put('users/:id/role')
  updateRole(
    @CurrentUser() admin: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRoleDto
  ) {
    return this.admin.updateRole(id, dto.role, admin.id);
  }

  @Delete('users/:id')
  @HttpCode(204)
  removeUser(@CurrentUser() admin: AuthUser, @Param('id', ParseIntPipe) id: number) {
    this.admin.removeUser(id, admin.id);
  }

  // ------------------------------ Категории -------------------------------

  @Get('categories')
  listCategories() {
    return this.admin.listCategories();
  }

  @Post('categories')
  createCategory(@Body() dto: CategoryDto) {
    return this.admin.createCategory(dto);
  }

  @Put('categories/:slug')
  updateCategory(@Param('slug') slug: string, @Body() dto: CategoryDto) {
    return this.admin.updateCategory(slug, dto);
  }

  @Delete('categories/:slug')
  @HttpCode(204)
  removeCategory(@Param('slug') slug: string) {
    this.admin.removeCategory(slug);
  }
}