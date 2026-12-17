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
import { JwtAuthGuard, AuthUser } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { MedicinesService, ListQuery } from './medicines.service';
import { MedicineDto } from './dto/medicine.dto';

/** Все маршруты монтируются под /api/medicines и защищены JwtAuthGuard */
@Controller('medicines')
@UseGuards(JwtAuthGuard)
export class MedicinesController {
  constructor(private readonly medicines: MedicinesService) {}

  /** GET /api/medicines?category=&status=&search=&sort= */
  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: ListQuery) {
    return this.medicines.list(user.id, query);
  }

  @Get(':id')
  getById(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.medicines.getById(user.id, id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: MedicineDto) {
    return this.medicines.create(user.id, dto);
  }

  @Put(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: MedicineDto
  ) {
    return this.medicines.update(user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    this.medicines.remove(user.id, id);
  }
}