# Руководство по установке MediaMTX Video Wall System

## Содержание

1. [Установка с Docker](#установка-с-docker)
2. [Установка без Docker](#установка-без-docker)
3. [Первоначальная настройка](#первоначальная-настройка)
4. [Проверка работоспособности](#проверка-работоспособности)

---

## Установка с Docker

### Требования

- Docker 20.10+
- Docker Compose 2.0+
- 4GB RAM (минимум)
- 50GB+ свободного места на диске

### Шаг 1: Клонирование репозитория

```bash
git clone https://github.com/farrux1505/mediamtx-video-wall.git
cd mediamtx-video-wall
```

### Шаг 2: Запуск системы

```bash
# Запуск в фоновом режиме
docker-compose up -d

# Просмотр логов
docker-compose logs -f
```

### Шаг 3: Проверка статуса

```bash
docker-compose ps
```

Вы должны увидеть 3 запущенных контейнера:
- `mediamtx` - MediaMTX сервер
- `mediamtx-backend` - Backend API
- `mediamtx-frontend` - Nginx frontend

### Шаг 4: Доступ к системе

Откройте браузер: `http://localhost`

---

## Установка без Docker

### Ubuntu/Debian

#### 1. Установка зависимостей

```bash
# Обновление системы
sudo apt update && sudo apt upgrade -y

# Установка Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Установка Nginx
sudo apt install -y nginx

# Проверка версий
node --version
npm --version
```

#### 2. Установка MediaMTX

```bash
# Скачивание последней версии
wget https://github.com/bluenviron/mediamtx/releases/download/v1.4.0/mediamtx_v1.4.0_linux_amd64.tar.gz

# Распаковка
tar -xzf mediamtx_v1.4.0_linux_amd64.tar.gz

# Установка
sudo mv mediamtx /usr/local/bin/
sudo chmod +x /usr/local/bin/mediamtx

# Создание пользователя
sudo useradd -r -s /bin/false mediamtx

# Создание директорий
sudo mkdir -p /etc/mediamtx
sudo mkdir -p /var/log/mediamtx
sudo mkdir -p /var/recordings

# Копирование конфигурации
sudo cp config/mediamtx.yml /etc/mediamtx/mediamtx.yml

# Права доступа
sudo chown -R mediamtx:mediamtx /var/log/mediamtx
sudo chown -R mediamtx:mediamtx /var/recordings
```

#### 3. Создание systemd service для MediaMTX

```bash
sudo nano /etc/systemd/system/mediamtx.service
```

Содержимое файла:

```ini
[Unit]
Description=MediaMTX Server
Documentation=https://github.com/bluenviron/mediamtx
After=network.target

[Service]
Type=simple
User=mediamtx
Group=mediamtx
ExecStart=/usr/local/bin/mediamtx /etc/mediamtx/mediamtx.yml
Restart=always
RestartSec=5
StandardOutput=append:/var/log/mediamtx/mediamtx.log
StandardError=append:/var/log/mediamtx/mediamtx-error.log

# Security
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/var/log/mediamtx /var/recordings

[Install]
WantedBy=multi-user.target
```

```bash
# Запуск сервиса
sudo systemctl daemon-reload
sudo systemctl enable mediamtx
sudo systemctl start mediamtx

# Проверка статуса
sudo systemctl status mediamtx
```

#### 4. Установка Backend

```bash
cd backend

# Установка зависимостей
npm install --production

# Создание .env файла
cp .env.example .env

# Редактирование конфигурации
nano .env
```

Настройте следующие параметры в `.env`:

```env
PORT=3000
NODE_ENV=production

MEDIAMTX_API_URL=http://localhost:9997
MEDIAMTX_CONFIG_PATH=/etc/mediamtx/mediamtx.yml
CAMERAS_DB_PATH=/var/lib/mediamtx/cameras.json

RECORDINGS_PATH=/var/recordings
RECORDINGS_RETENTION_DAYS=7

ALLOWED_ORIGINS=*
```

#### 5. Создание systemd service для Backend

```bash
sudo nano /etc/systemd/system/mediamtx-backend.service
```

Содержимое файла:

```ini
[Unit]
Description=MediaMTX Backend API
After=network.target mediamtx.service

[Service]
Type=simple
User=www-data
Group=www-data
WorkingDirectory=/path/to/mediamtx-video-wall/backend
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=5
Environment=NODE_ENV=production
StandardOutput=append:/var/log/mediamtx/backend.log
StandardError=append:/var/log/mediamtx/backend-error.log

[Install]
WantedBy=multi-user.target
```

Замените `/path/to/mediamtx-video-wall` на реальный путь к проекту.

```bash
# Запуск сервиса
sudo systemctl daemon-reload
sudo systemctl enable mediamtx-backend
sudo systemctl start mediamtx-backend

# Проверка статуса
sudo systemctl status mediamtx-backend
```

#### 6. Настройка Nginx

```bash
sudo nano /etc/nginx/sites-available/mediamtx
```

Содержимое файла:

```nginx
server {
    listen 80;
    server_name _;  # Замените на ваш домен

    root /path/to/mediamtx-video-wall/frontend;
    index index.html;

    # Логи
    access_log /var/log/nginx/mediamtx-access.log;
    error_log /var/log/nginx/mediamtx-error.log;

    # Frontend
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api/ {
        proxy_pass http://localhost:3000/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_cache_bypass $http_upgrade;
    }

    # Recordings
    location /recordings/ {
        alias /var/recordings/;
        autoindex off;
    }
}
```

```bash
# Активация конфигурации
sudo ln -s /etc/nginx/sites-available/mediamtx /etc/nginx/sites-enabled/

# Удаление default конфигурации
sudo rm /etc/nginx/sites-enabled/default

# Проверка конфигурации
sudo nginx -t

# Перезапуск Nginx
sudo systemctl restart nginx
```

---

## Первоначальная настройка

### 1. Проверка доступности

Откройте браузер и перейдите:
- Frontend: `http://localhost`
- Backend API: `http://localhost:3000/api/health`

### 2. Добавление тестовой камеры

Перейдите в раздел "Камеры" и добавьте камеру:

**Для тестирования без реальной камеры:**

Вы можете использовать публичный тестовый поток:

```
ID: test_stream
Название: Тестовый поток
IP: rtsp.stream
Порт: 554
RTSP путь: /pattern
Логин: (пусто)
Пароль: (пусто)
```

**Для реальной IP-камеры:**

Узнайте RTSP URL вашей камеры. Обычно это:
- Hikvision: `rtsp://admin:password@ip:554/Streaming/Channels/101`
- Dahua: `rtsp://admin:password@ip:554/cam/realmonitor?channel=1&subtype=0`
- Generic: `rtsp://admin:password@ip:554/stream1`

### 3. Просмотр видеостены

После добавления камеры:
1. Перейдите на главную страницу (Видеостена)
2. Выберите макет (2×2, 3×3, 4×4)
3. Поток должен автоматически загрузиться

---

## Проверка работоспособности

### Проверка MediaMTX

```bash
# Статус сервиса
sudo systemctl status mediamtx

# Логи
sudo journalctl -u mediamtx -f

# API тест
curl http://localhost:9997/v3/config/global/get
```

### Проверка Backend

```bash
# Статус сервиса
sudo systemctl status mediamtx-backend

# Health check
curl http://localhost:3000/api/health

# Список камер
curl http://localhost:3000/api/cameras
```

### Проверка портов

```bash
# Проверка открытых портов
sudo netstat -tulpn | grep -E '(80|3000|8554|8888|8889|9997)'
```

Должны быть открыты:
- `80` - Nginx (frontend)
- `3000` - Backend API
- `8554` - MediaMTX RTSP
- `8888` - MediaMTX HLS
- `8889` - MediaMTX WebRTC
- `9997` - MediaMTX API

### Проверка логов

```bash
# MediaMTX
sudo tail -f /var/log/mediamtx/mediamtx.log

# Backend
sudo tail -f /var/log/mediamtx/backend.log

# Nginx
sudo tail -f /var/log/nginx/mediamtx-access.log
```

---

## Возможные проблемы

### Порт уже используется

Если порт 80 занят:

```bash
# Найти процесс
sudo lsof -i :80

# Остановить apache2 (если установлен)
sudo systemctl stop apache2
sudo systemctl disable apache2
```

### Ошибки прав доступа

```bash
# Для директории recordings
sudo chown -R mediamtx:mediamtx /var/recordings
sudo chmod -R 755 /var/recordings

# Для конфигурации
sudo chown -R mediamtx:mediamtx /etc/mediamtx
```

### MediaMTX не запускается

```bash
# Проверка конфигурации
mediamtx /etc/mediamtx/mediamtx.yml --check

# Подробные логи
sudo journalctl -u mediamtx -n 100 --no-pager
```

---

## Обновление системы

### Docker

```bash
docker-compose down
git pull
docker-compose pull
docker-compose up -d
```

### Без Docker

```bash
# Остановка сервисов
sudo systemctl stop mediamtx mediamtx-backend

# Обновление кода
git pull

# Обновление зависимостей
cd backend
npm install

# Запуск сервисов
sudo systemctl start mediamtx mediamtx-backend
```

---

## Следующие шаги

1. Настройте HTTPS (см. документацию Let's Encrypt)
2. Настройте резервное копирование записей
3. Настройте мониторинг системы
4. Добавьте аутентификацию
5. Настройте firewall

Для получения дополнительной информации см. [README.md](README.md)
