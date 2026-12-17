import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Загрузка .env без внешних зависимостей (аналог dotenv).
 * ВАЖНО: этот файл импортируется первым в main.ts, до модулей Nest,
 * потому что JwtModule читает JWT_SECRET при создании модуля.
 */
const envPath = resolve(process.cwd(), '.env');

if (existsSync(envPath)) {
  process.loadEnvFile(envPath);
}