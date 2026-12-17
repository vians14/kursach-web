# Где и как дешевле захостить курсовую

Требование: приложение должно открываться **из интернета по IP-адресу**, без домена,
и состоять из трёх частей — фронтенд, бэкенд, база данных.

В нашем проекте это уже так: NestJS раздаёт и `dist` фронтенда, и `/api`, а база —
JSON-файл рядом с сервером. Значит, нужен **один маленький VPS** (виртуальный сервер
с Linux). Никаких отдельных хостингов для БД и фронтенда не требуется.

---

## 1. Почему именно VPS, а не «бесплатный хостинг»

| Вариант | Статический IP | Работает по IP без домена | Цена | Годится |
|---|---|---|---|---|
| **VPS (KVM)** | да, выдаётся навсегда | да | 180–550 ₽/мес | ✅ да |
| Shared-хостинг (cPanel и т.п.) | обычно да, но Node.js не запустить | частично | 150–400 ₽/мес | ❌ нет Node |
| Render / Railway / Vercel (free) | нет: адрес вида `app.onrender.com` | нет | 0 ₽ | ❌ требует домен и «засыпает» |
| GitHub Pages | нет, только статика | нет | 0 ₽ | ❌ нет бэкенда и БД |
| Домашний ПК + проброс портов | зависит от провайдера, часто серый IP | часто нет | 0 ₽ | ⚠️ ненадёжно |

Причина простая: бесплатные PaaS-площадки дают **поддомен**, а не IP, и не держат
процесс постоянно (Render засыпает через 15 минут простоя). Для зачётного требования
«доступ по статическому IP» нужен именно VPS.

> Проверить свой IP: если провайдер даёт «серый» адрес (за NAT), проброс портов с
> домашнего компьютера не сработает — сайт не будет виден из интернета.

---

## 2. Сколько это стоит (декабрь 2026)

Минимальная конфигурация для этого проекта с огромным запасом: **1 vCPU, 512 МБ–1 ГБ RAM,
5–15 ГБ SSD**. Сборка Angular требует памяти, поэтому 1 ГБ удобнее, чем 512 МБ
(иначе сборку лучше делать локально и заливать готовый `dist`).

| Провайдер | Тариф | Цена/мес | Что дают |
|---|---|---|---|
| **Aéza** | SWE-PROMO | от ~180 ₽ (промо) | 1 vCPU, 4 ГБ, 10 ГБ NVMe, KVM — лучшее соотношение |
| **JustHost.ru** | базовый | 229–289 ₽ | 1 ядро, 512 МБ, 5 ГБ NVMe |
| **Timeweb Cloud** | минимальный | от ~250 ₽ | 1×3,3 ГГц, 1 ГБ, 15 ГБ NVMe, IPv4 включён |
| **reg.ru** | C1-M1-D10 | ~490–513 ₽ | 1 ядро, 1 ГБ, 10 ГБ NVMe, почасовая оплата |
| **RUVDS** | начальный | от ~300–400 ₽ | стабильный провайдер, частые акции |
| **FirstVDS** | начальный | от ~300 ₽ | конфигуратор, есть дешёвые линейки |

Цены — ориентир по публичным каталогам на декабрь 2026; перед заказом проверьте
актуальную сумму и что **IPv4-адрес входит в тариф** (у некоторых он оплачивается
отдельно). Промо-тарифы часто действуют только первый период — смотрите цену продления.

Источники по ценам:
[обзор VPS в Европе (megaobzor)](https://megaobzor.com/VPS-v-Evrope-v-2026-godu-reiting-provaiderov-s-cenami-i-lokacijami.html),
[подборка дешёвых VPS (vc.ru)](https://vc.ru/rating_top/3286049-deshevyy-vps-top-hostingov-s-vygodnymi-tarifami),
[reg.ru VPS](https://servercalc.ru/provajdery/regru/),
[Timeweb Cloud](https://hostertop.ru/providers/timeweb-cloud/),
[белые и серые IP (Yandex Cloud)](https://yandex.cloud/ru-kz/blog/white-grey-ip).

**Самый дешёвый реальный вариант:** промо-тариф Aéza или JustHost за 180–290 ₽/мес.
Годовая оплата обычно даёт скидку 10–20%.

Что НЕ нужно покупать: домен, SSL-сертификат (для доступа по IP он не нужен),
панель управления (ISPmanager и т.п.), выделенный IP как отдельную услугу —
он уже включён в VPS.

---

## 3. Пошаговая установка на VPS

Дальше предполагается Ubuntu 22.04/24.04 (обычно ставится в панели при создании).

### 3.1. Создать сервер

1. Зарегистрироваться у провайдера.
2. Выбрать минимальный тариф, локацию ближе к себе (Москва/СПб — меньше задержка).
3. ОС: **Ubuntu 24.04** (или 22.04).
4. Доплаты (панель, бэкапы) отключить — для курсовой не нужны.
5. Записать выданный **IP-адрес** и пароль root (или SSH-ключ).
6. В панели провайдера проверить, что IP именно **IPv4 и статический**.

### 3.2. Подключиться и обновить систему

```bash
ssh root@ВАШ_IP

apt update && apt upgrade -y
apt install -y git curl
```

### 3.3. Установить Node.js 22 (или новее)

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt install -y nodejs
node -v    # должно быть v22.x или выше
npm -v
```

### 3.4. Забрать проект

```bash
mkdir -p /srv && cd /srv
git clone <адрес-репозитория> medkit
cd medkit
```

Если репозитория нет — скопируйте папку с компьютера:

```bash
# с вашего ПК, в PowerShell:
scp -r "C:\Users\ЮВ\Desktop\Курсач веб" root@ВАШ_IP:/srv/medkit
```

> Папки `node_modules` и `dist` копировать не нужно — они соберутся на сервере.

### 3.5. Собрать фронтенд и бэкенд

```bash
cd /srv/medkit/frontend
npm ci
npm run build          # результат: dist/frontend/browser

cd /srv/medkit/backend
npm ci
npm run build          # TypeScript → dist/
```

Если на VPS 512 МБ памяти и сборка Angular падает — соберите `npm run build`
локально и залейте папку `frontend/dist` через `scp`.

### 3.6. Настроить `.env`

```bash
cd /srv/medkit/backend
cp .env.example .env

# сгенерировать нормальный секрет:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
nano .env
```

Вписать:

```ini
PORT=3000
JWT_SECRET=<вставьте сгенерированную строку>
DB_FILE=./data/db.json
```

### 3.7. Заполнить демо-данными (по желанию)

```bash
npm run seed
```

### 3.8. Открыть порт

```bash
ufw allow 22/tcp     # SSH — обязательно, иначе потеряете доступ
ufw allow 3000/tcp
ufw --force enable
```

Дополнительно: в панели провайдера может быть свой firewall — там тоже нужно
разрешить 3000/tcp.

### 3.9. Сделать автозапуск через systemd

Чтобы приложение поднималось само после перезагрузки сервера:

```bash
nano /etc/systemd/system/medkit.service
```

```ini
[Unit]
Description=Medkit SPA (NestJS)
After=network.target

[Service]
Type=simple
WorkingDirectory=/srv/medkit/backend
ExecStart=/usr/bin/node dist/main.js
Restart=always
RestartSec=5
Environment=NODE_ENV=production
User=root

[Install]
WantedBy=multi-user.target
```

```bash
systemctl daemon-reload
systemctl enable --now medkit
systemctl status medkit       # должно быть active (running)
```

Проверка:

```bash
curl http://localhost:3000/api/health
```

### 3.10. Открыть из интернета

В браузере: `http://ВАШ_IP:3000`

Должна открыться главная страница. Вход: `demo@medkit.ru` / `demo123`.

Проверка API снаружи:

```bash
curl http://ВАШ_IP:3000/api/health
```

---

## 4. Вариант «красивее», если есть 15 минут

Чтобы не писать порт `:3000` в адресе, поставьте nginx как прокси на 80-й порт.

```bash
apt install -y nginx
nano /etc/nginx/sites-available/medkit
```

```nginx
server {
    listen 80 default_server;
    server_name _;

    client_max_body_size 2m;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
ln -sf /etc/nginx/sites-available/medkit /etc/nginx/sites-enabled/medkit
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx
ufw allow 80/tcp
```

Теперь сайт доступен просто как `http://ВАШ_IP`. Порт 3000 можно закрыть
(`ufw delete allow 3000/tcp`) — снаружи он больше не нужен.

---

## 5. Обновление приложения

```bash
cd /srv/medkit
git pull

cd frontend && npm ci && npm run build
cd ../backend && npm ci && npm run build

systemctl restart medkit
```

Проверить, что поднялось:

```bash
systemctl status medkit --no-pager
journalctl -u medkit -n 50 --no-pager
```

---

## 6. Резервная копия базы

Вся база — один файл:

```bash
# копия на сервере
cp /srv/medkit/backend/data/db.json /root/db-$(date +%F).json

# забрать к себе на компьютер (PowerShell):
scp root@ВАШ_IP:/srv/medkit/backend/data/db.json "C:\Users\ЮВ\Desktop\db-backup.json"
```

Можно поставить в cron ежедневную копию:

```bash
crontab -e
# строка: каждый день в 3:00
0 3 * * * cp /srv/medkit/backend/data/db.json /root/db-$(date +\%F).json
```

---

## 7. Частые проблемы на сервере

| Симптом | Причина / решение |
|---|---|
| `curl localhost:3000` работает, снаружи — нет | Не открыт порт: `ufw allow 3000/tcp` и firewall в панели провайдера |
| `EADDRINUSE` | Порт занят другим процессом: `ss -tlnp \| grep 3000`, либо поменяйте `PORT` |
| «Собранный фронтенд не найден» | Не выполнен `npm run build` в `frontend/`, либо сервис запущен не из `backend/` |
| 502 от nginx | Приложение не запущено: `systemctl status medkit` |
| После перезагрузки сайт не открывается | Не сделан `systemctl enable medkit` |
| Уведомления браузера не показываются | Notification API требует `https` или `localhost`; по `http://IP` приложение показывает напоминание всплывающим сообщением внутри страницы |
| Сборка падает по памяти | Соберите фронтенд локально и залейте `dist`, либо возьмите тариф с 1 ГБ RAM |

---

## 8. Короткая шпаргалка

```bash
# один раз
ssh root@IP
apt update && apt install -y git curl
curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt install -y nodejs
git clone <repo> /srv/medkit && cd /srv/medkit
(cd frontend && npm ci && npm run build)
(cd backend && npm ci && npm run build && cp .env.example .env && npm run seed)
sed -i "s|change-me-to-a-long-random-string|$(node -e 'console.log(require("crypto").randomBytes(32).toString("hex"))')|" backend/.env
ufw allow 22/tcp && ufw allow 3000/tcp && ufw --force enable
systemctl enable --now medkit

# проверить
curl http://localhost:3000/api/health
# открыть в браузере
http://IP:3000
```

**Итого:** один VPS за ~180–300 ₽/мес, 20–30 минут на установку, и приложение
открывается по статическому IP-адресу без домена — ровно как требует задание.