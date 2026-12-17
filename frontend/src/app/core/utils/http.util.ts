import { HttpErrorResponse } from '@angular/common/http';

/**
 * Достаёт человекочитаемое сообщение об ошибке из ответа сервера.
 *
 * NestJS кладёт текст в `message` (строка или массив строк),
 * а `error` содержит служебное имя вроде "Unauthorized". Поэтому сначала
 * смотрим `message`, и только потом `error`.
 */
export function httpErrorMessage(err: unknown, fallback = 'Произошла ошибка'): string {
  if (err instanceof HttpErrorResponse) {
    const body = err.error as unknown;

    if (body && typeof body === 'object') {
      const record = body as { message?: unknown; error?: unknown };

      // message: строка или массив строк (ValidationPipe)
      const message = record.message;
      if (typeof message === 'string' && message.trim()) return message;
      if (Array.isArray(message)) {
        const joined = message.filter((m) => typeof m === 'string').join('; ');
        if (joined.trim()) return joined;
      }

      // error: ваш текст из исключения, если message не пришёл
      const error = record.error;
      if (typeof error === 'string' && error.trim() && !isHttpStatusName(error)) {
        return error;
      }
    }

    if (typeof body === 'string' && body.trim() && !body.includes('<html')) return body;

    if (err.status === 0) return 'Сервер недоступен. Проверьте подключение к сети.';
    if (err.status === 401) return 'Неверная почта или пароль';
    if (err.status === 403) return 'Недостаточно прав для этого действия';
  }
  return fallback;
}

/** Служебные имена HTTP-статусов, которые не стоит показывать пользователю */
function isHttpStatusName(value: string): boolean {
  return [
    'Unauthorized',
    'Forbidden',
    'Bad Request',
    'Not Found',
    'Conflict',
    'Internal Server Error',
  ].includes(value);
}