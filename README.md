# Домашняя аптечка

SPA для управления домашней аптечкой и контроля сроков годности лекарств.
Курсовой проект: Angular (фронтенд) + NestJS (бэкенд) + JSON-база данных.

Всё приложение работает на **одном порту и одном IP-адресе**: NestJS раздаёт
и REST API `/api/*`, и собранный Angular-фронтенд.

---

## Что умеет

| Функция | Реализация |
|---|---|
| Каталог лекарств с категориями | `MedicinesComponent` + `CategoryService` |
| Учёт сроков годности | подсветка карточек: просрочено / истекает ≤30 дней / в порядке |
| Напоминания о приёме | Notification API + fallback на всплывающее сообщение |
| Личная история приёма | `HistoryComponent`, таблица `intakes` |
| Экспорт списка в аптеку | TXT, CSV (Excel), копирование, печать |
| Авторизация | JWT, bcrypt, защита маршрутов guard'ами |
| CRUD | создание, чтение, изменение, удаление лекарств и записей приёма |

## Технологии

- **Фронтенд:** Angular 20, standalone-компоненты, сигналы, Reactive Forms, lazy loading.
- **Бэкенд:** NestJS 12, модули, контроллеры, сервисы, DTO + ValidationPipe.
- **База данных:** JSON-файл `backend/data/db.json` (без внешнего сервера БД).
- **Аутентификация:** JWT (7 дней), пароли — bcrypt.

---

## Структура проекта

```
Курсач веб/
├── backend/                    # NestJS + JSON-БД
│   ├── src/
│   │   ├── database/           # DatabaseService — чтение/запись db.json
│   │   ├── auth/               # регистрация, вход, профиль, JWT-guard
│   │   ├── medicines/          # CRUD лекарств, DTO, фильтры
│   │   ├── intakes/            # история приёма
│   │   ├── categories/         # справочник категорий
│   │   ├── app.module.ts
│   │   ├── main.ts             # точка входа: /api + раздача SPA
│   │   └── seed.ts             # демо-данные
│   ├── data/db.json            # сама база (создаётся автоматически)
│   ├── .env.example
│   └── package.json
├── frontend/                   # Angular SPA
│   └── src/app/
│       ├── core/               # модели, сервисы, guards, interceptor
│       ├── modules/
│       │   ├── public/         # МОДУЛЬ 1 — открытая часть
│       │   ├── auth/           # МОДУЛЬ 2 — вход и регистрация
│       │   └── cabinet/        # МОДУЛЬ 3 — личный кабинет
│       └── shared/             # pipes, directives, компоненты
└── docs/                       # три обязательные схемы
```

---

## Быстрый старт

### 1. Бэкенд

```bash
cd backend
npm install
cp .env.example .env          # Windows: copy .env.example .env
npm run build
npm run seed                  # демо-данные: demo@medkit.ru / demo123
npm start
```

Сервер поднимется на <http://localhost:3000>.

### 2. Фронтенд

```bash
cd frontend
npm install
npm run build                 # собирает в frontend/dist/frontend/browser
```

После сборки достаточно перезапустить бэкенд — он сам раздаст свежий фронтенд
по тому же адресу <http://localhost:3000>.

### Режим разработки

Терминал 1 — бэкенд с авто-пересборкой:

```bash
cd backend && npm run dev
```

Терминал 2 — Angular dev-сервер с hot-reload:

```bash
cd frontend && npm start      # http://localhost:4200
```

Чтобы запросы с порта 4200 попадали на API, добавьте proxy-файл или соберите
прод-сборку (см. выше). Для курсовой достаточно прод-сборки.

---

## Демо-доступ

```
E-mail: demo@medkit.ru
Пароль: demo123
```

В демо-аптечке 8 лекарств: одно просрочено, три истекают в течение 30 дней,
по одному закончилось и в порядке. Есть 3 записи истории приёма.

---

## Как выполнены требования курсовой

### 1. Три глобальных модуля

| Модуль | Маршрут | Доступ | Файл маршрутов |
|---|---|---|---|
| Открытая часть | `/`, `/about` | без входа | `modules/public/public.routes.ts` |
| Авторизация | `/auth/login`, `/auth/register` | только без сессии | `modules/auth/auth.routes.ts` |
| Закрытая часть | `/app/**` | только с JWT | `modules/cabinet/cabinet.routes.ts` |

Каждый модуль лениво загружается через `loadChildren`, у каждого свой файл
маршрутов.

### 2. Защита маршрутов

- `authGuard` — на всём модуле `cabinet`: без токена редирект на
  `/auth/login?returnUrl=<куда шёл>`.
- `guestGuard` — на модуле `auth`: авторизованного сразу уводит в кабинет.
- `authInterceptor` — подставляет `Authorization: Bearer <token>` во все
  запросы к `/api`.
- На сервере каждый маршрут с данными дополнительно закрыт `JwtAuthGuard`,
  а сервисы фильтруют записи по `userId` — чужую аптечку получить нельзя.

### 3. Обязательные технологии Angular

| Сущность | Где используется |
|---|---|
| Компоненты | 15+ компонентов, разбитых по модулям |
| Сервисы | `AuthService`, `MedicineService`, `IntakeService`, `CategoryService`, `ExportService`, `NotificationService`, `ToastService`, `SessionStore` |
| Маршрутизация | 3 модуля, lazy loading, параметры маршрута `:id` |
| Guards | `authGuard`, `guestGuard` |
| Reactive Forms | формы входа, регистрации, карточки лекарства, профиля, истории |
| Pipes | `dateRu`, `expiryLeft`, `pluralRu` (кастомные) + встроенные `date` |
| Директивы | `appExpiryHighlight` — подсветка по сроку годности |
| HTTP + Interceptor | `provideHttpClient(withInterceptors([...]))` |
| Сигналы | состояние загрузки, фильтры, списки во всех страницах |
| Control flow | `@if`, `@for`, `@switch` вместо старых директив |

### 4. CRUD полностью

- **Create:** `POST /api/medicines`, `POST /api/intakes`
- **Read:** `GET /api/medicines` (с фильтрами), `GET /api/medicines/:id`, `GET /api/intakes`
- **Update:** `PUT /api/medicines/:id`, `PUT /api/auth/profile`
- **Delete:** `DELETE /api/medicines/:id`, `DELETE /api/intakes/:id`

### 5. Запросы к БД — только из сервисов

Компоненты не импортируют `HttpClient`. Все обращения к API инкапсулированы
в сервисах из `core/services/`. На сервере с файлом базы работает только
`DatabaseService`, доступный остальным сервисам через DI.

### 6. Три схемы

| Схема | Файл |
|---|---|
| Карта сайта | [`docs/scheme-1-site-map.svg`](docs/scheme-1-site-map.svg) |
| Бизнес-процесс (путь пользователя) | [`docs/scheme-2-business-process.svg`](docs/scheme-2-business-process.svg) |
| Функциональная (компоненты + сервисы + поток данных) | [`docs/scheme-3-functional.svg`](docs/scheme-3-functional.svg) |

Схемы открываются в браузере. Для вставки в пояснительную записку удобно
экспортировать их в PNG (в Word: «Вставка → Рисунки», либо открыть SVG в
браузере и сделать снимок экрана).

---

## API

Все маршруты начинаются с `/api`. Защищённые требуют заголовок
`Authorization: Bearer <token>`.

### Авторизация

| Метод | Путь | Тело / ответ |
|---|---|---|
| POST | `/api/auth/register` | `{email, name, password}` → `{user, token}` |
| POST | `/api/auth/login` | `{email, password}` → `{user, token}` |
| GET | `/api/auth/me` | → `{user}` |
| PUT | `/api/auth/profile` | `{name}` → `{user}` |

### Лекарства

| Метод | Путь | Параметры |
|---|---|---|
| GET | `/api/medicines` | `?category=&status=expired\|soon\|ok&search=&sort=expiry\|-expiry\|name\|-name\|quantity\|-quantity\|created` |
| GET | `/api/medicines/:id` | — |
| POST | `/api/medicines` | `{name, categorySlug, form, dosage, quantity, expiryDate, notes, reminderTime}` |
| PUT | `/api/medicines/:id` | то же тело |
| DELETE | `/api/medicines/:id` | → 204 |

### История приёма и категории

| Метод | Путь |
|---|---|
| GET | `/api/intakes` |
| POST | `/api/intakes` — `{medicineId, takenAt, dose, note}` |
| DELETE | `/api/intakes/:id` |
| GET | `/api/categories` |
| GET | `/api/health` |

Пример проверки через curl:

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@medkit.ru","password":"demo123"}'

curl http://localhost:3000/api/medicines \
  -H "Authorization: Bearer <TOKEN_ИЗ_ОТВЕТА>"
```

---

## База данных (JSON)

Файл `backend/data/db.json` создаётся автоматически при первом запуске.

```jsonc
{
  "meta":      { "version": 1, "updatedAt": "..." },
  "counters":  { "users": 1, "medicines": 8, "intakes": 3 },
  "users":     [ { "id": 1, "email": "...", "name": "...", "passwordHash": "..." } ],
  "categories":[ { "slug": "analgesic", "name": "Обезболивающие", "color": "#ef4444" } ],
  "medicines": [ { "id": 1, "userId": 1, "name": "...", "expiryDate": "2027-05-12", ... } ],
  "intakes":   [ { "id": 1, "userId": 1, "medicineId": 1, "takenAt": "...", ... } ]
}
```

Как это работает:

1. При старте `DatabaseService` читает файл в память.
2. Чтение идёт из памяти — быстро и просто.
3. После каждой операции изменения вызывается `save()`: запись во временный
   файл и атомарное переименование, чтобы база не побилась при сбое.
4. Резервная копия — просто копия файла `db.json`.

Сбросить базу: остановить сервер, удалить `backend/data/db.json`, запустить
`npm run seed` снова.

---

## Переменные окружения

Файл `backend/.env` (скопируйте из `.env.example`):

```ini
PORT=3000
JWT_SECRET=длинная-случайная-строка
DB_FILE=./data/db.json
```

`JWT_SECRET` обязательно поменяйте перед публикацией — иначе токены сможет
подделать кто угодно, зная значение по умолчанию.

---

## Публикация на сервере

Пошаговая инструкция по дешёвому хостингу со статическим IP —
в файле [`docs/HOSTING.md`](docs/HOSTING.md).

Коротко:

```bash
# на сервере
git clone <репозиторий> app && cd app
cd frontend && npm ci && npm run build && cd ..
cd backend && npm ci && npm run build && npm run seed && npm start
```

Приложение будет доступно по `http://<IP-сервера>:3000`.

---

## Возможные проблемы

| Симптом | Причина и решение |
|---|---|
| `Собранный фронтенд не найден` | Не выполнен `npm run build` в `frontend/` |
| 401 на всех запросах | Истёк токен — выйдите и войдите заново |
| Уведомления не появляются | Notification API требует https или localhost; по http-IP показывается всплывающее сообщение внутри страницы |
| Порт занят | Измените `PORT` в `backend/.env` |
| Пустая аптечка после входа | Это новый пользователь; данные не смешиваются между аккаунтами |