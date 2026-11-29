# Chess AI Analyzer

**تحلیل و بازی شطرنج آفلاین با موتور واقعی Stockfish.**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

هیچ API ابری، حساب کاربری، CDN، فونت خارجی یا موتور ساختگی وجود ندارد. هر
ارزیابی از یک فرآیند Stockfish روی دستگاه شما و از طریق UCI میآید و قوانین شطرنج
توسط `chess.js` اجرا میشوند. رابط کاربری یک PWA محلی است که در مرورگر، Termux یا
WebView اندروید کار میکند.

![تحلیل زنده MultiPV با فلشهای روی صفحه](./screenshots/desktop-analysis.png)

🌐 **به زبان دیگر بخوانید:** [فارسی](./README.md) · [English](./readme/README.en.md) · [العربية](./readme/README.ar.md) · [বাংলা](./readme/README.bn.md) · [Deutsch](./readme/README.de.md) · [Español](./readme/README.es.md) · [Français](./readme/README.fr.md) · [हिन्दी](./readme/README.hi.md) · [Bahasa Indonesia](./readme/README.id.md) · [Italiano](./readme/README.it.md) · [日本語](./readme/README.ja.md) · [한국어](./readme/README.ko.md) · [Nederlands](./readme/README.nl.md) · [Polski](./readme/README.pl.md) · [Português](./readme/README.pt.md) · [Русский](./readme/README.ru.md) · [ไทย](./readme/README.th.md) · [Türkçe](./readme/README.tr.md) · [Українська](./readme/README.uk.md) · [Tiếng Việt](./readme/README.vi.md) · [简体中文](./readme/README.zh-CN.md) · [繁體中文](./readme/README.zh-TW.md)

## چرا این پروژه؟

- **موتور واقعی، عمق واقعی.** تحلیل زنده MultiPV (سه خط برتر)، نوار ارزیابی،
  فلشهای رنگی بهترین حرکت، پیشنمایش خط PV، عمق/امتیاز/زمان و لغو جستجو، تماماً
  از طریق یک صف سریال واحد.
- **به دلخواه بازی کنید.** انسان در مقابل انسان یا انسان در مقابل موتور، انتخاب
  رنگ و سطح قدرت، ساعت واقعی شطرنج با افزایش زمان، عقبزدن و شروع مجدد.
- **هر حرکت را بررسی کنید.** تحلیل کامل بازی، حرکات را دستهبندی میکند (بهترین،
  عالی، خوب، نادقیق، اشتباه، اشتباه بزرگ، فرصت برد ازدسترفته، درخشان)، دقت هر دو
  بازیکن را میدهد و حرکت شما را با بهترین حرکت Stockfish مقایسه میکند.
- **بازیهای شما متعلق به شماست.** ذخیره، تغییر نام، بازبینی، ادامه و صدور PGN.
  تحلیل بهازای هر بازی ذخیره و در صورت تغییر بازی یا تنظیمات موتور باطل میشود.
- **ساختهشده برای صفحههای کوچک.** رابط RTL فارسی و LTR انگلیسی، پوستههای چوبی،
  ۱۲ مهره SVG محلی، پنلهای تبشده، ورودی لمسی و کشیدنی، و PWA قابلنصب با عملکرد
  آفلاین.

| میزکار | موبایل |
| --- | --- |
| ![فضای تحلیل روی میزکار](./screenshots/desktop-analysis.png) | ![صفحه تحلیل روی موبایل](./screenshots/mobile-analysis.png) |

## شروع سریع

به [Bun](https://bun.sh) و یک باینری Stockfish نیاز دارید. Docker لازم نیست.

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

سپس <http://127.0.0.1:8787> را در مرورگر باز کنید. سرور پیشفرض فقط به
`127.0.0.1` متصل میشود (`HOST` و `PORT` قابل تغییراند).

در اندروید/Termux:

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

آنگاه `http://127.0.0.1:8787` را در کروم باز کنید و از گزینه «افزودن به صفحه
خانه» برای نصب PWA استفاده کنید.

دستورهای مفید:

```bash
bun run env              # بررسی پلتفرم، نسخه Bun، مسیر موتور و دستدهی UCI
bun run verify-engine    # بررسی زنده UCI با Stockfish
bun run build:web        # بازسازی فقط باندل رابط
bun test                 # اجرای کامل تستها
bun run generate:icons   # بازتولید آیکونهای PWA
bun run generate:skins   # بازتولید پوستههای صفحه
```

### یافتن Stockfish

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish`
→ مسیر سیستمی Termux → `/usr/bin/stockfish` → `/usr/local/bin/stockfish` → `PATH`.
این جستجو از `which` استفاده نمیکند. باینری منتشرشده Stockfish شبکه NNUE خود را
داخل دارد، بنابراین فایل `.nnue` جداگانه لازم نیست.

## معماری کلی

```
مرورگر / WebView ──HTTP──▶ سرور Bun (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA، رابط RTL/LTR       /api/* + فایلهای ثابت        UCI، یک فرآیند،
   app.js باندلشده         صف سریال تحلیل              جستجوی MultiPV
```

دو درز کوچک، منطق آزمودهشده را از میزبان جدا نگه میدارند:

- `src/client/api.ts` تنها جایی است که `/api/*` را صدا میزند و میتواند با IPC
  Tauri جایگزین شود.
- `EngineTransport` خطمحور است، بنابراین پروسه محلی، پل JNI یا wasm همگی میتوانند
  `UciEngine` را تغذیه کنند.

```
src/
  chess/          پوشه قوانین، FEN/SAN/PGN و snapshot
  engine/         UciEngine، parser، انتقال و یافتن موتور
  classification/ افت سانتیپاون، کیفیت حرکت، دقت و حافظهنهان
  server/         مسیرهای HTTP و سرویسهای تحلیل/بازی
  storage/        ذخیرهسازی اتمی JSON و سازگارکنندههای Tauri
  shared/         منطق خالص: ساعت، جهت، قدرت و اعتبارسنجی
  client/         facade API و پل Tauri
web/              index.html، styles.css، app.ts → app.js، service worker
scripts/          ساخت، بررسی محیط، تأیید موتور و تولید داراییها
src-tauri/        بکاند Tauri 2 (دستورات موتور و ذخیرهسازی خصوصی)
tests/            تستهای واحد و یکپارچگی
data/             بازیها و تحلیلهای اجرایی (در گیت نادیده گرفته میشوند)
```

## API محلی

| Endpoint | کار |
| --- | --- |
| `GET /api/status` | مسیر، نسخه و وضعیت اتصال موتور |
| `POST /api/analyze` / `POST /api/stop` | تحلیل زنده MultiPV / لغو |
| `POST /api/game-analysis/start` `status` `stop` | کار تحلیل کامل بازی |
| `GET /api/games` `POST` | فهرست / ذخیره بازیها |
| `GET|PUT|PATCH|DELETE /api/games/:id` | خواندن / ویرایش / تغییرنام / حذف |
| `GET /api/games/:id/pgn` | صدور PGN |
| `GET /api/games/:id/analysis` | تحلیل ذخیرهشده بازی |
| `POST /api/pgn/import` | اعتبارسنجی و وارد کردن PGN |
| `/api/play/*` | حالت بازی با موتور |
| `/api/wake-lock/*` | قفل بیداری اختیاری Termux |

ورودی UCI در سمت سرور اعتبارسنجی میشود (فقط موقعیتهای FEN، فیلدهای محدود و
لیست سفید دستورات) و ورودی نامعتبر با ۴۲۲ پاسخ میدهد. مثال:
`curl -sS http://127.0.0.1:8787/api/status`.

## وضعیت پلتفرمها

| هدف | وضعیت |
| --- | --- |
| مرورگر / PWA (سرور Bun) | کار میکند؛ نصبشدنی، پوسته آفلاین، موتور زنده از طریق localhost |
| Termux / WebView اندروید | کار میکند؛ قفل بیداری اختیاری است |
| میزکار Tauri 2 | بکاند کامپایل و دستوراتش تست شدهاند؛ اجرای کامل میزکار هنوز تأیید نشده است |
| APK مستقل | در دست ساخت؛ [docs/ANDROID.md](./docs/ANDROID.md) |

## مستندات

- [معماری](./docs/ARCHITECTURE.md)
- [یادداشتهای مهاجرت رابط](./docs/FRONTEND-MIGRATION.md)
- [ساخت اندروید](./docs/ANDROID.md)
- [قواعد دستهبندی حرکات](./src/classification/README.md)
- [قالب ذخیرهسازی](./src/storage/README.md)
- [جزئیات سرور](./src/server/README.md)

## محدودیتها

- تحلیل بازی ذخیرهنشده فقط در حافظه است.
- بازی ذخیرهشده جایگزین نمیشود؛ ویرایشهای بازبینی تا زمان ذخیره صریح در حافظهاند.
- باینری sidecar ویندوز بستهبندی نشده؛ مسیر نصب پشتیبانی شده PWA است.
- برنامه میزکار بهصورت کامل آزمایش نشده است؛ تصاویر بالا رابط مرورگر/PWA را نشان میدهند.

## مجوز

MIT — [LICENSE](./LICENSE).
