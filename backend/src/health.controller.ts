import { Controller, Get } from '@nestjs/common';
import { DatabaseService } from './database/database.service';

/**
 * Служебный контроллер: проверка живости сервера.
 * GET /api/health
 */
@Controller()
export class HealthController {
  constructor(private readonly database: DatabaseService) {}

  @Get('health')
  health() {
    return {
      ok: true,
      db: this.database.path,
      time: new Date().toISOString(),
    };
  }
}