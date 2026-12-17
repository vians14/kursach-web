// Загрузка .env строго до импорта модулей Nest: JwtModule читает секрет при создании
import './load-env';

import { ValidationPipe, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { AppModule } from './app.module';
import { DatabaseService } from './database/database.service';

/** Папка с собранной Angular-справкой (dist/frontend/browser) */
const FRONTEND_DIST = resolve(__dirname, '..', '..', 'frontend', 'dist', 'frontend', 'browser');

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const logger = new Logger('Bootstrap');

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.enableCors();

  // Все маршруты начинаются с /api, чтобы не конфликтовать со статикой SPA
  app.setGlobalPrefix('api');

  // Валидация DTO: лишние поля отбрасываются, ошибки — 400 с сообщением
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
      stopAtFirstError: true,
    })
  );

  // Лог API-запросов
  app.use((req: { method: string; originalUrl: string }, _res: unknown, next: () => void) => {
    if (req.originalUrl.startsWith('/api')) {
      logger.log(`${req.method} ${req.originalUrl}`);
    }
    next();
  });

  const port = Number(process.env.PORT) || 3000;

  // ---------- Раздача собранного Angular-приложения ----------
  if (existsSync(FRONTEND_DIST)) {
    app.useStaticAssets(FRONTEND_DIST, { index: false });

    // SPA-fallback: любой не-API путь отдаёт index.html,
    // дальше маршрутизацией занимается Angular Router
    app.use((req: { method: string; path: string }, res: any, next: () => void) => {
      if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
      res.sendFile(join(FRONTEND_DIST, 'index.html'));
    });
  } else {
    logger.warn(`Собранный фронтенд не найден: ${FRONTEND_DIST}`);
    logger.warn('Выполните: cd frontend && npm install && npm run build');
  }

  await app.listen(port, '0.0.0.0');

  const db = app.get(DatabaseService);
  logger.log(`Сервер запущен:      http://localhost:${port}`);
  logger.log(`API health:          http://localhost:${port}/api/health`);
  logger.log(`JSON-база данных:    ${db.path}`);
  logger.log(`Фронтенд:            ${FRONTEND_DIST}`);
}

void bootstrap();