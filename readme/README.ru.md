# Chess AI Analyzer

**Офлайн-анализ и игра в шахматы с настоящим локальным движком Stockfish.**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

Никакого облачного API, аккаунта, CDN, удалённых шрифтов и имитации движка. Каждая оценка поступает от процесса Stockfish на вашем компьютере через UCI; правила шахмат берутся из `chess.js`. Интерфейс — локальное PWA, которое работает в браузере, в Termux или в Android WebView.

![Chess AI Analyzer — живой MultiPV-анализ со стрелками на доске](../screenshots/desktop-analysis.png)

🌐 **Read in another language:** [فارسی](../README.md) · [English](./README.en.md) · [العربية](./README.ar.md) · [বাংলা](./README.bn.md) · [Deutsch](./README.de.md) · [Español](./README.es.md) · [Français](./README.fr.md) · [हिन्दी](./README.hi.md) · [Bahasa Indonesia](./README.id.md) · [Italiano](./README.it.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Português](./README.pt.md) · [Русский](./README.ru.md) · [ไทย](./README.th.md) · [Türkçe](./README.tr.md) · [Українська](./README.uk.md) · [Tiếng Việt](./README.vi.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md)

## Почему он вам понравится

- **Настоящий движок, настоящая глубина.** Живой MultiPV-анализ (топ-3 линии), полоса оценки, цветные стрелки лучших ходов, предварительный просмотр PV, глубина/оценка/время и отменяемые поиски через единую сериализованную очередь движка.
- **Играйте как вам удобно.** Человек против человека или человек против движка, выбор цветов и уровней силы, настоящие шахматные часы с инкрементом, отмена и перезапуск.
- **Разберите каждый ход.** Анализ всей партии классифицирует каждый ход (лучший, отличный, хороший, неточность, ошибка, грубая ошибка, упущенная победа, блестящий), показывает точность обеих сторон и сравнивает с лучшим ходом Stockfish.
- **Ваши партии остаются вашими.** Сохраняйте, переименовывайте, воспроизводите, продолжайте и экспортируйте партии в PGN. Анализ кэшируется для каждой партии и сбрасывается при изменении партии или настроек движка.
- **Создано для маленьких экранов.** RTL-интерфейс на персидском и LTR-интерфейс на английском, деревянные темы доски, 12 локально сгенерированных SVG-фигур, рабочее пространство с вкладками, управление касанием/перетаскиванием и устанавливаемое офлайн PWA.

| Компьютер | Мобильный |
| --- | --- |
| ![Рабочее пространство анализа на компьютере](../screenshots/desktop-analysis.png) | ![Доска анализа на мобильном](../screenshots/mobile-analysis.png) |

## Быстрый старт

Вам нужны [Bun](https://bun.sh) и бинарный файл Stockfish. Docker не требуется.

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

Откройте <http://127.0.0.1:8787> в браузере. По умолчанию сервер слушает только `127.0.0.1` (`HOST` и `PORT` могут это переопределить).

На Android/Termux:

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

Затем откройте `http://127.0.0.1:8787` в Chrome и используйте **Добавить на главный экран**, чтобы установить PWA.

Полезные команды:

```bash
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # live UCI checks against Stockfish
bun run build:web        # rebuild the UI bundle only
bun test                 # full test suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

### Поиск движка

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish` → системный путь Termux → `/usr/bin/stockfish` → `/usr/local/bin/stockfish` → `PATH`. Поиск никогда не вызывает `which` через оболочку. Выпущенный бинарный файл Stockfish содержит встроенную сеть NNUE, поэтому отдельный файл `.nnue` не требуется.

## Как всё устроено

```
Browser / WebView ──HTTP──▶ Bun server (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA, RTL/LTR UI          /api/* + static files             UCI, one process,
   bundled app.js           serialised analysis queue         MultiPV search
```

Два небольших стыка делают протестированную логику независимой от хоста:

- `src/client/api.ts` — единственный модуль, который обращается к `/api/*`; его можно заменить на IPC Tauri.
- `EngineTransport` работает по строкам, поэтому локальный процесс, JNI-мост или wasm-воркер могут управлять `UciEngine`.

```
src/
  chess/          rules wrapper, FEN/SAN/PGN, snapshots
  engine/         UciEngine, UCI parser, transport, engine discovery
  classification/ centipawn loss, move quality, accuracy, caches
  server/         HTTP routes, analysis/game-analysis/play services
  storage/        atomic JSON stores and Tauri adapters
  shared/         pure logic: clocks, orientation, strength, validation
  client/         API facade and Tauri bridge
web/              index.html, styles.css, app.ts → app.js, service worker
scripts/          build, env check, engine verification, asset generators
src-tauri/        Tauri 2 back end (engine commands, app-private storage)
tests/            unit and integration tests
data/             runtime games and analyses (gitignored)
```

## HTTP API

| Endpoint | Назначение |
| --- | --- |
| `GET /api/status` | путь к движку, версия и состояние соединения |
| `POST /api/analyze` / `POST /api/stop` | живой MultiPV-анализ / отмена |
| `POST /api/game-analysis/start` `status` `stop` | задача анализа всей партии |
| `GET /api/games` `POST` | список / сохранение партий |
| `GET|PUT|PATCH|DELETE /api/games/:id` | загрузка / обновление / переименование / удаление |
| `GET /api/games/:id/pgn` | экспорт PGN |
| `GET /api/games/:id/analysis` | кэшированный анализ |
| `POST /api/pgn/import` | проверка и импорт PGN |
| `/api/play/*` | режим игры с движком |
| `/api/wake-lock/*` | дополнительная блокировка сна Termux |

Ввод UCI проверяется на стороне сервера (только позиции в формате FEN, ограниченные поля и белый список команд); некорректный ввод возвращает 422. Попробуйте `curl -sS http://127.0.0.1:8787/api/status`.

## Состояние платформ

| Платформа | Состояние |
| --- | --- |
| Browser / PWA (Bun server) | Работает; устанавливаемое офлайн-приложение, живой движок через localhost |
| Termux / Android WebView | Работает; блокировка сна необязательна |
| Tauri 2 desktop | Бэкенд компилируется, его команды протестированы; полный сквозной запуск на десктопе ещё не проверен |
| Standalone APK | В разработке; см. [docs/ANDROID.md](../docs/ANDROID.md) |

## Документация

- [Архитектура](../docs/ARCHITECTURE.md)
- [Заметки о миграции фронтенда](../docs/FRONTEND-MIGRATION.md)
- [Заметки о сборке для Android](../docs/ANDROID.md)
- [Правила классификации](../src/classification/README.md)
- [Формат хранилища](../src/storage/README.md)
- [Внутреннее устройство сервера](../src/server/README.md)

## Известные ограничения

- Анализ несохранённой партии существует только в памяти.
- Сохранённые партии не перезаписываются на месте; изменения анализа остаются в памяти до сохранения.
- Пакет для Windows пока не собран; поддерживаемый способ установки — PWA.
- Десктопное приложение не проверено сквозным прогоном; скриншоты выше показывают интерфейс браузера/PWA.

## Лицензия

MIT — см. [LICENSE](../LICENSE).
