import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard, AuthUser } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { IntakesService } from './intakes.service';
import { IntakeDto } from '../medicines/dto/medicine.dto';

@Controller('intakes')
@UseGuards(JwtAuthGuard)
export class IntakesController {
  constructor(private readonly intakes: IntakesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.intakes.list(user.id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: IntakeDto) {
    return this.intakes.create(user.id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    this.intakes.remove(user.id, id);
  }
}