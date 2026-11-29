# Chess AI Analyzer

**Автономний аналіз і гра в шахи з реальним локальним движком Stockfish.**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

Немає хмарного API, облікового запису, CDN, віддалених шрифтів і симульованого
движка. Кожна оцінка надходить від процесу Stockfish на вашому комп'ютері через
UCI; правила шахів походять від `chess.js`. Інтерфейс — локальний PWA, який
працює у браузері, у Termux або в Android WebView.

![Chess AI Analyzer — живий аналіз MultiPV зі стрілками на дошці](../screenshots/desktop-analysis.png)

🌐 **Read in another language:** [فارسی](./README.fa.md) · [English](../README.md) · [العربية](./README.ar.md) · [বাংলা](./README.bn.md) · [Deutsch](./README.de.md) · [Español](./README.es.md) · [Français](./README.fr.md) · [हिन्दी](./README.hi.md) · [Bahasa Indonesia](./README.id.md) · [Italiano](./README.it.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Português](./README.pt.md) · [Русский](./README.ru.md) · [ไทย](./README.th.md) · [Türkçe](./README.tr.md) · [Українська](./README.uk.md) · [Tiếng Việt](./README.vi.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md)

## Чому вам це сподобається

- **Справжній движок, справжня глибина.** Живий аналіз MultiPV (топ-3 лінії),
  шкала оцінки, кольорові стрілки найкращих ходів, попередній перегляд PV,
  глибина/оцінка/час і скасовувані пошуки через одну серіалізовану чергу
  движка.
- **Грайте як хочете.** Людина проти людини або людина проти движка, вибір
  кольорів і рівнів сили, справжні шахові годинники з інкрементом, скасування
  ходу та перезапуск.
- **Перегляньте кожен хід.** Аналіз усієї партії класифікує кожен хід (найкращий,
  відмінний, добрий, неточності, помилка, груба помилка, пропущена перемога,
  блискучий), показує точність обох сторін і порівнює з найкращим ходом
  Stockfish.
- **Ваші партії залишаються вашими.** Зберігайте, перейменовуйте, відтворюйте,
  продовжуйте та експортуйте партії у PGN. Аналіз кешується для кожної партії й
  анулюється при зміні партії або налаштувань движка.
- **Створено для маленьких екранів.** Інтерфейс RTL перською та LTR англійською,
  дерев'яні теми дошки, 12 локально згенерованих фігур SVG, вкладений робочий
  простір, введення дотиком/перетягуванням і встановлюваний автономний PWA.

| Робочий стіл | Мобільний |
| --- | --- |
| ![Аналітичний робочий простір на робочому столі](../screenshots/desktop-analysis.png) | ![Аналітична дошка на мобільному пристрої](../screenshots/mobile-analysis.png) |

## Швидкий старт

Вам потрібні [Bun](https://bun.sh) та двійковий файл Stockfish. Docker не
потрібен.

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

Відкрийте <http://127.0.0.1:8787> у браузері. Сервер за замовчуванням
прив'язується лише до `127.0.0.1` (`HOST` і `PORT` можуть це змінити).

На Android/Termux:

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

Потім відкрийте `http://127.0.0.1:8787` у Chrome і скористайтеся
**«Додати на головний екран»**, щоб встановити PWA.

Корисні команди:

```bash
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # live UCI checks against Stockfish
bun run build:web        # rebuild the UI bundle only
bun test                 # full test suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

### Пошук движка

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish`
→ системний шлях Termux → `/usr/bin/stockfish` → `/usr/local/bin/stockfish` →
`PATH`. Виявлення ніколи не викликає `which` через оболонку. Випущений
двійковий файл Stockfish містить мережу NNUE всередині, тому окремий файл
`.nnue` не потрібен.

## Як це працює разом

```
Browser / WebView ──HTTP──▶ Bun server (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA, RTL/LTR UI          /api/* + static files             UCI, one process,
   bundled app.js           serialised analysis queue         MultiPV search
```

Два невеликі стики зберігають протестовану логіку незалежною від середовища:

- `src/client/api.ts` — єдиний модуль, який викликає `/api/*`; його можна
  замінити на Tauri IPC.
- `EngineTransport` працює рядково, тому локальний процес, міст JNI або воркер
  wasm можуть керувати `UciEngine`.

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

| Кінцева точка | Призначення |
| --- | --- |
| `GET /api/status` | шлях до движка, версія та стан з'єднання |
| `POST /api/analyze` / `POST /api/stop` | живий аналіз MultiPV / скасування |
| `POST /api/game-analysis/start` `status` `stop` | завдання перегляду всієї партії |
| `GET /api/games` `POST` | список / збереження партій |
| `GET|PUT|PATCH|DELETE /api/games/:id` | завантаження / оновлення / перейменування / видалення |
| `GET /api/games/:id/pgn` | експорт PGN |
| `GET /api/games/:id/analysis` | кешований перегляд |
| `POST /api/pgn/import` | перевірка та імпорт PGN |
| `/api/play/*` | режим гри з движком |
| `/api/wake-lock/*` | необов'язкове блокування сну Termux |

Вхідні дані UCI перевіряються на сервері (лише позиції FEN, обмежені поля та білий
список команд); некоректні дані повертають 422. Спробуйте
`curl -sS http://127.0.0.1:8787/api/status`.

## Стан платформ

| Ціль | Стан |
| --- | --- |
| Браузер / PWA (сервер Bun) | Працює; встановлюється, автономна оболонка, живий движок через localhost |
| Termux / Android WebView | Працює; блокування сну необов'язкове |
| Tauri 2 для робочого столу | Серверна частина компілюється та її команди протестовано; повний запуск на робочому столі від початку до кінця ще не перевірено |
| Окремий APK | У розробці; див. [docs/ANDROID.md](../docs/ANDROID.md) |

## Документація

- [Архітектура](../docs/ARCHITECTURE.md)
- [Нотатки щодо міграції фронтенду](../docs/FRONTEND-MIGRATION.md)
- [Нотатки щодо збірки Android](../docs/ANDROID.md)
- [Правила класифікації](../src/classification/README.md)
- [Формат зберігання](../src/storage/README.md)
- [Внутрішня будова сервера](../src/server/README.md)

## Відомі обмеження

- Перегляд незбереженої партії існує лише в пам'яті.
- Збережені партії не перезаписуються на місці; зміни перегляду залишаються в
  пам'яті, доки не буде збережено.
- Додаток-супутник для Windows ще не запаковано; підтримуваним способом
  встановлення є PWA.
- Десктопний застосунок не було перевірено від початку до кінця; наведені вище
  знімки інтерфейсу показують інтерфейс браузера/PWA.

## Ліцензія

MIT — див. [LICENSE](../LICENSE).
