# 🎥 RTSP Web Video Wall

Веб-приложение для отображения нескольких RTSP потоков в виде видео-стены в реальном времени.

## ✨ Возможности

- **Множественные RTSP потоки**: Поддержка нескольких камер одновременно
- **Гибкие макеты**: Переключение между 1x1, 2x2, 3x3, 4x4 сетками
- **Режим полного экрана**: Для максимального просмотра
- **Индикаторы статуса**: Визуальные индикаторы состояния потоков
- **Автоматическое переподключение**: Восстановление при потере соединения
- **Низкая задержка**: Оптимизированная потоковая передача
- **Адаптивный дизайн**: Работает на различных устройствах
- **Горячие клавиши**: Быстрое управление с клавиатуры

## 🛠️ Технологии

- **Backend**: Node.js, Express
- **Frontend**: HTML5, CSS3, JavaScript
- **Streaming**: FFmpeg, node-rtsp-stream, JSMpeg
- **WebSocket**: Для передачи видео в реальном времени

## 📋 Требования

Перед установкой убедитесь, что у вас установлено:

- **Node.js** (v14 или выше) - [Скачать](https://nodejs.org/)
- **FFmpeg** - [Скачать](https://ffmpeg.org/download.html)
- **npm** (обычно идет с Node.js)

### Установка FFmpeg

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install ffmpeg
```

**macOS (Homebrew):**
```bash
brew install ffmpeg
```

**Windows:**
Скачайте с [официального сайта](https://ffmpeg.org/download.html) и добавьте в PATH

Проверьте установку:
```bash
ffmpeg -version
```

## 🚀 Установка

1. **Клонируйте репозиторий:**
```bash
git clone https://github.com/farrux1505/farrux1505.git
cd farrux1505
```

2. **Установите зависимости:**
```bash
npm install
```

3. **Настройте камеры в `config.json`:**
```json
{
  "cameras": [
    {
      "id": "camera1",
      "name": "Камера 1",
      "rtspUrl": "rtsp://username:password@camera-ip:554/stream1",
      "wsPort": 9999
    },
    {
      "id": "camera2",
      "name": "Камера 2",
      "rtspUrl": "rtsp://username:password@camera-ip:554/stream2",
      "wsPort": 9998
    }
  ],
  "server": {
    "port": 3000,
    "host": "0.0.0.0"
  }
}
```

**Параметры:**
- `id`: Уникальный идентификатор камеры
- `name`: Отображаемое имя камеры
- `rtspUrl`: RTSP URL вашей камеры
- `wsPort`: Уникальный WebSocket порт для каждой камеры

4. **Запустите сервер:**
```bash
npm start
```

Для разработки с автоперезагрузкой:
```bash
npm run dev
```

5. **Откройте в браузере:**
```
http://localhost:3000
```

## ⚙️ Конфигурация

### Формат RTSP URL

Стандартный формат:
```
rtsp://username:password@ip_address:port/path
```

Примеры:
```
rtsp://admin:12345@192.168.1.100:554/stream1
rtsp://admin:password@camera.local:554/h264/ch1/main/av_stream
rtsp://192.168.1.100:8554/live.sdp
```

### Популярные форматы камер

**Hikvision:**
```
rtsp://username:password@ip:554/Streaming/Channels/101
```

**Dahua:**
```
rtsp://username:password@ip:554/cam/realmonitor?channel=1&subtype=0
```

**Axis:**
```
rtsp://username:password@ip:554/axis-media/media.amp
```

**TP-Link:**
```
rtsp://username:password@ip:554/stream1
```

### Настройка портов

Каждая камера требует уникальный WebSocket порт:
- Камера 1: 9999
- Камера 2: 9998
- Камера 3: 9997
- И т.д.

Убедитесь, что порты не используются другими приложениями.

## 🎮 Управление

### Кнопки интерфейса

- **2x2 / 3x3 / 4x4**: Переключение макета сетки
- **📺 Полный экран**: Включение/выключение полноэкранного режима
- **🔄 Обновить**: Перезагрузка всех потоков

### Горячие клавиши

- `F` - Полноэкранный режим
- `L` - Переключение макета
- `R` - Обновить потоки
- `ESC` - Выход из полноэкранного режима

## 🔧 API Endpoints

### GET /api/cameras
Получить список всех камер и их статус
```json
[
  {
    "id": "camera1",
    "name": "Камера 1",
    "wsPort": 9999,
    "status": "active"
  }
]
```

### GET /api/config
Получить конфигурацию сервера
```json
{
  "server": {
    "port": 3000,
    "host": "0.0.0.0"
  },
  "cameras": [...]
}
```

### POST /api/stream/:id/restart
Перезапустить конкретный поток
```bash
curl -X POST http://localhost:3000/api/stream/camera1/restart
```

### GET /health
Проверка здоровья сервера
```json
{
  "status": "ok",
  "activeStreams": 4,
  "totalCameras": 4
}
```

## 🐛 Устранение неполадок

### Проблема: Видео не отображается

**Решение:**
1. Проверьте FFmpeg: `ffmpeg -version`
2. Убедитесь, что RTSP URL правильный
3. Проверьте сетевую доступность камеры: `ping camera-ip`
4. Проверьте логи сервера на ошибки
5. Убедитесь, что WebSocket порты не заняты

### Проблема: Высокая задержка

**Решение:**
1. Уменьшите разрешение в config.json:
```javascript
'-s': '320x240'  // вместо 640x480
```
2. Уменьшите битрейт:
```javascript
'-b:v': '500k'  // вместо 1000k
```

### Проблема: Порты заняты

**Решение:**
```bash
# Найти процесс на порту
lsof -i :9999
# или
netstat -ano | findstr :9999

# Убить процесс
kill -9 <PID>
```

### Проблема: Ошибка аутентификации RTSP

**Решение:**
1. Проверьте учетные данные
2. Убедитесь, что на камере включен RTSP
3. Проверьте разрешения пользователя на камере
4. Попробуйте URL без спецсимволов в пароле

## 📁 Структура проекта

```
rtsp-web-video-wall/
├── server.js              # Backend сервер
├── config.json            # Конфигурация камер
├── package.json           # Зависимости Node.js
├── .gitignore            # Git игнорируемые файлы
├── README.md             # Документация
└── public/               # Frontend файлы
    ├── index.html        # HTML страница
    ├── style.css         # Стили
    └── app.js            # JavaScript логика
```

## 🔐 Безопасность

**Важные рекомендации:**

1. **Не коммитьте учетные данные** в config.json
2. Используйте переменные окружения для чувствительных данных
3. Включите HTTPS для продакшена
4. Настройте firewall для ограничения доступа
5. Используйте сильные пароли для камер
6. Регулярно обновляйте зависимости: `npm audit fix`

## 🌐 Деплой в продакшен

### Использование PM2

```bash
# Установка PM2
npm install -g pm2

# Запуск приложения
pm2 start server.js --name rtsp-video-wall

# Автозапуск при перезагрузке
pm2 startup
pm2 save
```

### Использование Docker

Создайте `Dockerfile`:
```dockerfile
FROM node:14
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

Запуск:
```bash
docker build -t rtsp-video-wall .
docker run -p 3000:3000 rtsp-video-wall
```

## 📝 Лицензия

MIT License - свободно используйте для личных и коммерческих проектов.

## 👤 Автор

**farrux1505**

## 🤝 Содействие

Пул реквесты приветствуются! Для крупных изменений сначала откройте issue.

## 📞 Поддержка

Если у вас есть вопросы или проблемы, создайте issue в репозитории.

---

**Примечание:** Убедитесь, что у вас есть разрешения на доступ к RTSP потокам и что использование соответствует местным законам и политикам конфиденциальности.
