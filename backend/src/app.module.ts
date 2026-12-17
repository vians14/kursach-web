import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { MedicinesModule } from './medicines/medicines.module';
import { IntakesModule } from './intakes/intakes.module';
import { CategoriesModule } from './categories/categories.module';
import { AdminModule } from './admin/admin.module';
import { HealthController } from './health.controller';

/**
 * Корневой модуль приложения.
 * Собирает вместе: БД, авторизацию, лекарства, историю приёма, категории, админку.
 */
@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    MedicinesModule,
    IntakesModule,
    CategoriesModule,
    AdminModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}