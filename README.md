# MediaMTX Video Wall System

Централизованная система видеонаблюдения на базе MediaMTX для просмотра потоков с IP-камер, записи видеоархива и удобного управления через веб-интерфейс.

## Возможности

### Видеостена
- Одновременный просмотр до 16 камер
- Переключаемые макеты: 1×1, 2×2, 3×3, 4×4
- Поддержка HLS и WebRTC для низкой задержки
- Автоматический реконнект при потере соединения
- Полноэкранный режим

### Запись видео
- Автоматическая запись в формате FMP4 (Fragmented MP4)
- Разбиение по времени (по умолчанию 1 час на сегмент)
- Автоматическое удаление старых записей (по умолчанию 7 дней)
- Просмотр и скачивание записей через веб-интерфейс
- Статистика по использованию дискового пространства

### Управление камерами
- Простой веб-интерфейс для добавления/удаления камер
- Автоматическая генерация конфигурации MediaMTX
- Проверка подключения к камерам
- Группировка камер по объектам
- Индивидуальные настройки для каждой камеры
- Source on Demand для экономии ресурсов

## Архитектура

```
┌─────────────────┐
│   Frontend      │  Nginx (порт 80)
│   (HTML/JS)     │
└────────┬────────┘
         │
┌────────▼────────┐
│   Backend API   │  Node.js/Express (порт 3000)
│   (Express)     │
└────────┬────────┘
         │
┌────────▼────────┐
│    MediaMTX     │  Стриминг сервер
│                 │  - RTSP: 8554
│                 │  - HLS: 8888
│                 │  - WebRTC: 8889
│                 │  - API: 9997
└─────────────────┘
```

## Требования

### Для Docker (рекомендуется)
- Docker 20.10+
- Docker Compose 2.0+
- 4GB RAM (минимум), 8GB+ (рекомендуется)
- 50GB+ свободного места на диске для записей

### Для установки без Docker
- Node.js 18+
- MediaMTX v1.0+
- Nginx (опционально, для production)
- Linux/Windows Server

## Быстрый старт с Docker

### 1. Клонирование репозитория

```bash
git clone https://github.com/farrux1505/mediamtx-video-wall.git
cd mediamtx-video-wall
```

### 2. Запуск системы

```bash
docker-compose up -d
```

### 3. Доступ к веб-интерфейсу

Откройте браузер и перейдите на `http://localhost`

- **Видеостена**: `http://localhost/`
- **Управление камерами**: `http://localhost/pages/cameras.html`
- **Архив записей**: `http://localhost/pages/recordings.html`
- **Настройки**: `http://localhost/pages/settings.html`

### 4. Добавление первой камеры

1. Перейдите в раздел "Камеры"
2. Нажмите "Добавить камеру"
3. Заполните форму:
   - **ID**: уникальный идентификатор (например, `camera_1`)
   - **Название**: понятное имя камеры
   - **IP адрес**: IP адрес камеры
   - **RTSP порт**: обычно 554
   - **RTSP путь**: путь к потоку (например, `/stream1`)
   - **Логин/Пароль**: учетные данные камеры
4. Нажмите "Добавить"

## Структура проекта

```
mediamtx-video-wall/
├── backend/              # Backend API (Node.js/Express)
│   ├── routes/          # API маршруты
│   ├── services/        # Бизнес-логика
│   ├── utils/           # Утилиты
│   └── server.js        # Главный файл сервера
├── frontend/            # Веб-интерфейс
│   ├── css/            # Стили
│   ├── js/             # JavaScript
│   ├── pages/          # HTML страницы
│   └── index.html      # Главная страница (видеостена)
├── config/              # Конфигурационные файлы
│   ├── mediamtx.yml    # Конфигурация MediaMTX
│   └── cameras.json    # База данных камер
├── recordings/          # Директория для записей
├── logs/               # Логи системы
├── docker-compose.yml  # Docker Compose конфигурация
└── README.md           # Документация

```

## API Endpoints

### Cameras

```
GET    /api/cameras          # Получить все камеры
GET    /api/cameras/:id      # Получить камеру по ID
POST   /api/cameras          # Добавить камеру
PUT    /api/cameras/:id      # Обновить камеру
DELETE /api/cameras/:id      # Удалить камеру
POST   /api/cameras/:id/test # Проверить подключение
```

### Streams

```
GET /api/streams              # Получить активные потоки
GET /api/streams/:pathName    # Информация о потоке
GET /api/streams/:id/urls     # Получить URLs потока
POST /api/streams/:id/kick    # Отключить поток
```

### Recordings

```
GET    /api/recordings                    # Все записи
GET    /api/recordings/camera/:cameraId   # Записи камеры
GET    /api/recordings/stats              # Статистика
DELETE /api/recordings/:cameraId/:filename # Удалить запись
```

## Конфигурация

### Основные настройки (config/mediamtx.yml)

- **Логирование**: `logLevel: debug`
- **RTSP порт**: 8554
- **HLS порт**: 8888
- **WebRTC порт**: 8889
- **API порт**: 9997
- **Срок хранения**: 168h (7 дней)
- **Формат записи**: FMP4

### Backend настройки (.env)

- **PORT**: 3000
- **RECORDINGS_RETENTION_DAYS**: 7
- **MEDIAMTX_API_URL**: http://localhost:9997

## Технологии

- **MediaMTX** - RTSP/HLS/WebRTC стриминг сервер
- **Node.js + Express** - Backend API
- **Vanilla JavaScript** - Frontend
- **Docker + Docker Compose** - Контейнеризация
- **Nginx** - Веб-сервер и reverse proxy

## Безопасность

1. Измените пароли камер
2. Настройте firewall для ограничения доступа
3. Используйте HTTPS в production
4. Добавьте аутентификацию в Nginx

## Troubleshooting

### Камера не подключается
- Проверьте доступность: `ping <ip-камеры>`
- Проверьте RTSP URL через VLC
- Проверьте логи: `docker-compose logs mediamtx`

### Нет видео в браузере
- Проверьте поддержку HLS в браузере
- Откройте DevTools → Network
- Проверьте CORS настройки

### Высокая загрузка CPU
- Используйте субпотоки с меньшим разрешением
- Включите Source on Demand
- Уменьшите количество камер на видеостене

## Лицензия

MIT License

## Автор

Created by @farrux1505

Основано на [MediaMTX](https://github.com/bluenviron/mediamtx)
