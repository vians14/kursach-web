import { Global, Module } from '@nestjs/common';
import { DatabaseService } from './database.service';

/**
 * Глобальный модуль БД: DatabaseService доступен всем сервисам
 * без ручного импорта.
 */
@Global()
@Module({
  providers: [DatabaseService],
  exports: [DatabaseService],
})
export class DatabaseModule {}
