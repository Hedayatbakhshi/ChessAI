# معماری Chess AI Analyzer

## اصل کلی

همه چیز روی گوشی اجرا میشود:

```
[Browser: RTL fa UI + PWA/SW]  (مرحله ۳، ۴ و ۵)
        | HTTP over 127.0.0.1 (همیشه محلی، /api/* never cached)
        v
[Bun server]  (مرحله ۳، ۴ و ۵)
        |
        +--> [ChessGame + chess.js]   قوانین، FEN، SAN، PGN، undo/redo
        |
        +--> [AnalysisService]  --> [UciEngine] --> Stockfish 19 (persistent process)
        |                          stdout: info / bestmove
        |
        +--> [GameAnalysisService + classification] --> [AnalysisStore] data/analysis/
        |
        +--> [GameStore] data/games/   (clock اختیاری و frozen)
        |
        +--> [TermuxWakeLock]  --> termux-wake-lock / termux-wake-unlock (اختیاری)
```

هیچ درخواست خارجی، telemetry یا موتور جایگزین وجود ندارد. اگر مشکلی در موتور پیش بیاید، وضعیت صادقانه «موتور در دسترس نیست» گزارش میشود. ساعت، Wake Lock و PWA قابلیتهای جانبیاند و در قوانین شطرنج، FEN/PGN، Stockfish یا طبقهبندی دخالتی ندارند.

## لایههای پیادهشده

### مرحله ۱ — موتور

| ماژول | مسئولیت |
|---|---|
| `src/shared/types.ts` | قرارداد داده (`PrincipalVariation`, `AnalysisSnapshot`, ...) |
| `src/engine/enginePath.ts` | کشف باینری بدون `which`، با اولویت env/vendored/$PREFIX/PATH |
| `src/engine/UciEngine.ts` | فرآیند دائمی، handshake، waiter با timeout، drain stderr، `quit` تمیز |
| `src/engine/uciParser.ts` | تبدیل خطوط خام به `multipv/score/depth/pv/bestmove` |
| `scripts/check-env.ts` | تشخیص سریع محیط |
| `scripts/verify-engine.ts` | آزمایش UCI و چاپ سه حرکت برتر |
| `tests/uci.test.ts` | تست پارسر + اتصال واقعی |

### مرحله ۲ — قوانین

| ماژول | مسئولیت |
|---|---|
| `src/chess/types.ts` | انواع عمومی (`GameSnapshot`, `MoveRecord`, `EnginePosition`, ...) |
| `src/chess/moveUtils.ts` | تبدیل UCI/SAN به توصیف حرکت، ساخت `MoveRecord`، نرمالسازی metadata |
| `src/chess/game.ts` | کلاس `ChessGame`: تمام عملیات بازی + undo/redo + PGN + snapshot |
| `src/chess/index.ts` | barrel صادرات عمومی |
| `tests/chess.test.ts` | تست قوانین، حالتها و PGN |
| `tests/engine-chess.integration.test.ts` | هماهنگی chess.js ↔ Stockfish |

### مرحله ۳ — رابط کاربری و سرور محلی

| فایل | مسئولیت |
|---|---|
| `src/server/analysisService.ts` | تک فرآیند Stockfish، صف تحلیل، لغو جستجوی قبلی با `stop` |
| `src/server/index.ts` | سرور `127.0.0.1:8787`، API و سرو فایلهای ثابت |
| `src/chess/browser.ts` | نقطه ورود باندل مرورگر (همان لایه قوانین، without کپی) |
| `scripts/build-web.ts` | باندل `web/app.ts` با Bun.build به `web/app.js` |
| `web/index.html` | چیدمان RTL فارسی، بورد `dir="ltr"` |
| `web/styles.css` | تم تاریک چوبی و-responsive موبایل |
| `web/app.ts` | تعامل لمسی، رندر بورد/فلش، نوارها و دکمهها |
| `web/assets/pieces/*.svg` | ۱۲ مهره SVG محلی (سبک Staunton) |
| `tests/analysis-service.test.ts` | تست سرویس تحلیل و لغو/صف |

### مرحله ۳.۱ — حرفهایسازی مهرهها

| فایل | مسئولیت |
|---|---|
| `scripts/generate-pieces.ts` | منبع واحد طراحی ۱۲ مهره Staunton؛ بازتولید SVGها بدون تغییر نام/منطق |
| `tests/pieces.test.ts` | بررسی viewBox مربع، شفافیت، عدم متن/ایموجی و یکدستی گرادیان/سایه |

علت ظاهر نامناسب،SVGهای تک رنگ قدیمی با خط ضخیم و بدون حجم بصری بودند؛ CSS و `object-fit: contain` از قبل درست بودند و تغییری نکردند.

### مرحله ۳.۲ — اصلاح الگو و بافت صفحه

| فایل | مسئولیت |
|---|---|
| `reference/*.png` | دو تصویر مرجع (بدون تغییر) |
| `scripts/analyze-reference.ts` | دکد عینی PNG و اندازهگیری رنگ تمام ۶۴ خانه |
| `web/boardPattern.ts` | تابع خالص الگوی استاندارد (`a1` تیره) و تنوع بافت |
| `web/app.ts` | استفاده از تابع الگو بهجای عبارت معکوس قدیمی |
| `web/styles.css` | رنگهای مرجع + گرادیان رگه چوب محلی |
| `tests/board-pattern.test.ts` | تست ۶۴ خانه، ۶ خانه کلیدی، فلشها و حالت انتخاب |

علت جهت اشتباه: `(fileIndex + rank) % 2 === 1` بود که a1 را روشن میکرد؛ الگوی درست `(fileIndex + rank) % 2 === 0` است. مدل قادر به مشاهده تصویر نبود، بنابراین مقایسه براساس اندازهگیری پیکسل (نه ادعای بصری) انجام شد.

### مرحله ۴.۱ — ذخیره بازیها و PGN

| فایل | مسئولیت |
|---|---|
| `src/storage/gameStore.ts` | رکورد JSON در `data/games/<uuid>.json`، نوشتن اتمیک، لیست/دریافت/حذف و امضای تکراری |
| `src/storage/pgn.ts` | اعتبارسنجی PGN توسط `ChessGame`، پیامهای فارسی، نرمالسازی هدرها |
| `src/shared/types.ts` | انواع `SavedGameRecord`، `SavedGameSummary` و `PgnPayload` |
| `src/server/index.ts` | API محلی games و pgn/import |
| `web/index.html` / `web/styles.css` | پنل ذخیرهها، مودالها و نوار بازبینی (RTL/mobile) |
| `web/app.ts` | ذخیره، فهرست، بازکردن، حذف، صدور، وارد کردن و ناوبری بازبینی |
| `src/chess/game.ts` | متد جدید `exportFullPgn()`؛ `exportPgn()` بدون تغییر |
| `tests/storage.test.ts` | ماندگاری بعد از restart، چند بازی، حذف و جلوگیری از تکرار |
| `tests/pgn-management.test.ts` | PGN معتبر/نامعتبر، هدرها، قلعه/آنپاسان/ارتقا و بازبینی |

جریان ذخیره: رابط → `POST /api/games` → `parsePgn`/`payloadFromGame` → `GameStore.save` → فایل موقت → fsync → rename. تکراری بودن امضا پاسخ 409 میدهد.

جریان بازبینی: `GET /api/games/:id` → `ChessGame.importPgn(record.pgn)` → `goToPly()` برای ابتدا/قبلی/بعدی/پایان و انتخاب مستقیم حرکت. رکورد ذخیرهشده فقطخواندنی است و حالت بازبینی زدن حرکت جدید را مسدود میکند.

### مرحله ۴.۲ — تحلیل واقعی بازی و طبقهبندی حرکات

| فایل | مسئولیت |
|---|---|
| `src/classification/config.ts` | آستانهها، مقادیر مات/برد، presetهای fast/deep، نسخه الگوریتم `4.2.0` |
| `src/classification/scoring.ts` | نرمالسازی UCI → سفید، تبدیل به دید بازیکن، CP-loss و مقایسه مات |
| `src/classification/classify.ts` | دستهبندی محافظهکارانه (best … blunder، missed-win، brilliant، forced، book) |
| `src/classification/summary.ts` | شمارشها و فرمول دقت نمایی |
| `src/classification/cache.ts` | حافظه FEN با اعتبارسنجی FEN/تنظیمات/نسخه/عمق و سقف ۲۵۶ |
| `src/server/gameAnalysisService.ts` | کار پسزمینه با `jobId`، progress، لغو، رد نتیجه قدیمی، ذخیره نهایی |
| `src/server/analysisService.ts` | `analyzeExact()` با MultiPV=1 و بازگرداندن تنظیمات زنده در `finally` |
| `src/storage/analysisStore.ts` | ذخیره اتمیک `data/analysis/<gameId>.json`، اعتبارسنجی و باطلشدن |
| `src/storage/gameStore.ts` | صدور `gameSignature()` مشترک برای invalidation |
| `src/engine/UciEngine.ts` | ذخیره خطوط `id name/author` و `engineVersion()` واقعی |
| `src/shared/types.ts` | انواع `MoveAnalysis`, `GameAnalysisResult`, `StoredGameAnalysis`, `AnalysisProgress` |
| `web/index.html` / `web/styles.css` / `web/app.ts` | پنل «تحلیل بازی»، progress/stop، شمارشها، دقت، جزئیات و نشانگر رنگی حرکات |
| `tests/{classification,fen-cache,analysis-store,game-analysis}.test.ts` | تست منطق خالص، حافظه، ذخیره، موتور واقعی، لغو و صف |

جریان تحلیل: رابط → `POST /api/game-analysis/start` → `GameAnalysisService.start()` → صف سریال `AnalysisService.analyzeExact()` → ارزیابی قبل/بعد هر position → `classifyMove` → `summarizeMoves` → `AnalysisStore.save()` → poll وضعیت تا `done`. `gameId` تنها از سرور معتبر است؛ PGN بازی ذخیرهشده را سرور دوباره از دیسک میخواند تا دستکاری کلاینت ممکن نباشد.

نمایش: نتیجه هنگام باز کردن بازی ذخیرهشده با `/analysis?mode=...` بارگذاری میشود. هرگونه عدم تطابق امضا/تنظیمات/نسخه موتور → حذف نتیجه قدیمی و پاسخ ۴۰۹ با پیام فارسی. حذف بازی، فایل تحلیل آن را هم پاک میکند.

### مرحله ۴.۳ — جهتگیری بورد براساس رنگ بازیکن

| فایل | مسئولیت |
|---|---|
| `src/shared/orientation.ts` | توابع خالص: `orderedSquares()`, `squareCenter()`, `coordinateFor()`, `normalizePlayerColor()` |
| `src/shared/types.ts` | فیلد اختیاری `playerColor` در `SavedGameRecord` |
| `src/server/index.ts` | نرمالسازی و ذخیره رنگ هنگام `POST /api/games` |
| `web/index.html` / `web/styles.css` | مودال «شروع بازی جدید»، گزینه تنظیمات و جابهجایی نوار بازیکنان |
| `web/app.ts` | رندر خانهها به ترتیب نمایش، مختصات متناسب، فلشها و ذخیره رنگ |
| `tests/board-orientation.test.ts` | تست دو جهت، لمس، فلشها، قلعه/آنپاسان، بازبینی و ثبات FEN/PGN |

جهت سفید: خانهها از `a8` (بالاچپ) تا `h1` (پایینراست) رندر میشوند. جهت سیاه: همان بورد دقیقاً ۱۸۰ درجه چرخیده و از `h1` (بالاچپ) تا `a8` (پایینراست) رندر میشود. بنابراین `h1` در حالت سیاه بالاچپ و `a8` پایینراست است؛ نمونه ذکرشده در درخواست (`h1` پایینچپ، `a8` پایینراست) هندسه چرخش ۱۸۰ درجه را رعایت نمیکند و مبنای پیادهسازی، چرخش دقیق ۱۸۰ درجه قرار گرفت.

نکته کلیدی: `data-square` همیشه مربع واقعی شطرنج است و لمس همان رشته را به `ChessGame` میدهد. FEN، PGN، SAN، UCI، ارزیابی Stockfish و `gameSignature()` تغییری نکردهاند؛ رنگ فقط یک ترجیح نمایشی است. بازیهای قدیمی بدون `playerColor` پیشفرض سفید میگیرند.

### مرحله ۵ — ساعت شطرنج، Wake Lock و PWA

| فایل | مسئولیت |
|---|---|
| `src/shared/clock.ts` | ماشین حالت خالص ساعت: پریستها، نرمالسازی، شروع/توقف/ادامه، تعویض بعد از حرکت، increment، پرچم و سریالسازی |
| `src/shared/types.ts` | فیلد اختیاری `clock?: SavedClockSettings` در `SavedGameRecord` |
| `src/server/wakeLock.ts` | پوشش اختیاری `termux-wake-lock` با تزریق lookup/runner، idempotent و fail-safe |
| `src/server/index.ts` | نرمالسازی clock هنگام ذخیره، endpointهای `/api/wake-lock/*`، MIMEهای manifest/PNG، آزادسازی موقع خروج |
| `scripts/generate-icons.ts` | تولید محلی آیکون PNG ۱۹۲ و ۵۱۲ بدون کتابخانه تصویر |
| `web/manifest.webmanifest` | متادیتای نصب PWA با `standalone`، RTL و آیکونهای محلی |
| `web/sw.js` | offline shell network-first، `/api/*` هرگز cache نمیشود |
| `web/index.html` / `web/styles.css` | زمانبندی بازی جدید، دکمه pause/resume، قفل بیداری و استایلهای ساعت |
| `web/app.ts` | ادغام ساعت در رندر/حرکت/ذخیره/بازبینی، تیکر ۲۰۰ms، وضعیت Wake Lock و ثبت Service Worker |
| `tests/{clock,wake-lock,pwa}.test.ts` | تست تمام سناریوهای ساعت، Wake Lock و PWA |

**زمان:** مرجع زمانی `deadlineAt = Date.now() + remainingMs` است؛ `setInterval` فقط برچسبها را هر ۲۰۰ms تازه میکند و هرگز عددی را کم نمیکند. بنابراین رفتن به پسزمینه یا قفل صفحه زمان را متوقف نمیکند. `Date.now()` در تمام محاسبات خالص تزریق میشود تا قابل تست باشد.

**حالتها:** بازی جدید ساعت سفید را بلافاصله شروع میکند؛ فقط `game.playMove()` موفق (chess.js) `applyMoveClock()` را فراخوانی میکند، بنابراین حرکت غیرقانونی هیچ تغییری در ساعت ایجاد نمیکند. پرچم شدن زمان، بازی پایان میدهد و برندهٔ حریف را در `saveResult` و نوار وضعیت مینویسد. pause/resume با freezing و جابهجایی deadline پیاده شدهاند؛ بازبینی و بازی ذخیرهشده همیشه frozenاند.

**ذخیره:** `clockToSaved()` یک عکس frozen (بدون `running`/`deadlineAt`) به رکورد اضافه میکند. `gameSignature()` عمداً clock و playerColor را نادیده میگیرد تا تحلیل ذخیرهشده باطل نشود. بازیهای قدیمی بدون clock هنگام بارگذاری پیشفرض ۵+۰ میگیرند و frozen میمانند.

**Wake Lock:** فقط در تحلیل طولانی بازی و در صورت فعالسازی صریح کاربر (`chessai.wakeLock`) درخواست میشود؛ هنگام اتمام/توقف/خطا آزاد میشود. نبود ابزار، خطای فرمان یا محیط غیر-Termux هرگز موجب خطای تحلیل نمیشوند.

**PWA:** Manifest + Service Worker + آیکونهای محلی، امکانات نصب Chrome Add to Home Screen را میدهند. `/api/*` توسط SW دستکاری نمیشود تا اتصال Stockfish محلی زنده بماند. تمام فایلهای رابط (CSS/JS/مهرهها/آیکونها) در offline shell قرار دارند.

## قرارداد UCI

```
uci                         -> uciok
isready                     -> readyok
setoption name MultiPV value 3
setoption name Threads value 2
setoption name Hash value 64
isready                     -> readyok   (تأیید اعمال گزینهها)
position fen <startFen> moves <uci...>
go movetime 1500            -> info ... multipv N score cp|mate X depth D pv ...
                            -> bestmove <uci>
stop                        (لغو جستجوی قدیمی)
quit                        (پایان تمیز)

-- تحلیل بازی (مرحله ۴.۲):
setoption name MultiPV value 1
setoption name Threads value <1|2>
setoption name Hash value <32|64>
isready                     -> readyok
position fen <beforeFen>
go depth <8|14> movetime <350|1200> -> info ... score cp|mate ... depth D pv ...
                                    -> bestmove <uci>
-- بازگشت به پیشفرض زنده: MultiPV=3, Threads=2, Hash=64
```

نکات:

- waiter **قبل** از ارسال دستور ثبت میشود تا race رخ ندهد.
- خطوط stdout جریانی خوانده میشوند؛ بخشی از بافر از دست نمیرود.
- `info` بدون `pv` نادیده گرفته میشود؛ آخرین PV در هر `multipv` نگه داشته میشود.
- نمرات `mate` از `cp` جدا نگه داشته میشوند.
- `bestmove` با اولین حرکت `PV1` مقایسه میشود.

## قرارداد لایه قوانین

`ChessGame.playMove()` تنها مسیر ثبت حرکت است.chess.js تنها مرجع قانونی بودن است؛ هیچ قانونی دستی پیاده نشده است.

`GameSnapshot` تنها شیئی است که رابط کاربری رندر میکند:

```ts
{
  fen, startFen, board, turn, status,
  inCheck, isCheckmate, isStalemate, isDraw, isGameOver,
  legalMoves, moves, cursor, currentMoveIndex,
  canUndo, canRedo, pgn
}
```

مدل navigation:

- `moves` خط کامل بازی است.
- `cursor` تعداد پلای اعمالشده است.
- `undo()` / `redo()` با replay کردن همان حرکتها از `startFen` و از طریق chess.js کار میکنند.
- ثبت حرکت جدید بعد از undo، شاخه آینده را حذف میکند (branching).

پل ارتباطی با موتور:

```ts
const pos = game.getEnginePosition();
// { fen, uciMoves, uciPositionCommand: "position fen ... moves ..." }
engine.send(pos.uciPositionCommand);
```

استفاده از `position fen <startFen> moves ...` (بهجای فقط FEN جاری) تاریخچه تکرار position را هم در موتور حفظ میکند.

## تصمیمات منابع محدود

- یک فرآیند Stockfish واحد؛ چند جستجو همزمان ممنوع.
- `Threads=2`, `Hash=64MB`, `MultiPV=3`, `movetime≈1.5s` پیشفرض ایمن.
- صف درخواست و لغو جستجوی قبلی در `AnalysisService` پیاده شد؛ `termux-wake-lock` در مرحله ۵ بهصورت اختیاری و فقط برای تحلیل طولانی بازی اضافه شد.
- تحلیل بازی از همان تک فرآیند Stockfish استفاده میکند؛ تنظیمات موقتی آن در `finally` برگردانده میشوند و حافظه FEN حداکثر ۲۵۶ ورودی دارد.
- فقط وابستگی نصبشده `chess.js` است (~۰.۷MB، بدون وابستگی دیگر).

## نکات Compatibility کشفشده

- chess.js 1.4.0 در runtime متد `isCastle()` ندارد؛ از `isKingsideCastle()` / `isQueensideCastle()` و `flags` استفاده میشود.
- برای آنپاسان `isCapture()` و `captured` توسط chess.js خالیاند؛ در لایه ما فقط metadata نرمال میشود.
- `lan` معتبر است ولی UCI ما از `from/to/promotion` ساخته میشود تا صریح و قابل تست باشد.

### تمرکز روی رنگ هدف (طرح سادهشده)

| فایل | تغییر |
|---|---|
| `src/shared/focusColor.ts` | لایهٔ خالص تفسیر نمرات Stockfish از دید رنگ هدف، تشخیص اشتباهات همان رنگ و برچسب صادقانه |
| `web/app.ts` / `index.html` / `styles.css` | انتخاب رنگ هدف، نشان در پنل، توضیح دید هدف، جایگزین پیشنهادی برای اشتباهات و فلش پاسخ حریف |

هیچ جستوجوی شاخهای، Beam Search، Victory Search، endpoint، موتور یا وابستگی جدید اضافه نشد. `MultiPV=3`، قوانین، FEN/PGN، ساعت، Undo/Redo، ذخیره بازی و تحلیلهای قبلی دستنخوردهاند.

### معماری تک موتور و دو حالت بازی

- **تنها یک پردازش Stockfish** وجود دارد و متعلق به `AnalysisService` است.
- `PlayService` هیچ `UciEngine` جدید ایجاد نمیکند؛ جستجوی بازی از طریق `AnalysisService.playSearch()` به همان صف سریال (`tail`) اضافه میشود.
- قبل از هر جستجو، جستجوی قبلی متوقف و `bestmove` آنawait میشود؛ subscriber، safety timer و بافرها پاک و سپس `restoreLiveOptions()` تنظیمات زنده (`MultiPV=3`) را بازمیگرداند.
- در جستجوی بازی فقط `MultiPV` تغییر میکند؛ `Threads`/`Hash`/عمق/زمان دستکاری نمیشوند.
- دو حالت بازی: **PvP** (هر دو رنگ توسط انسان، بدون حرکت خودکار) و **PvE** ( موتور فقط در نوبت خود). حالتها در رابط `select` میشوند و تنظیمات مربوطه فقط در همان حالت نمایش داده میشوند.
- آزمایش ۲۰ حرکت متوالی: تعداد فرآیندهای Stockfish همیشه ۱ باقی ماند.

### حالت بازی با قدرت مستقل

| فایل | تغییر |
|---|---|
| `src/shared/playStrength.ts` | ۵۶ سطح هدف، Softmax با دمای حلشده روی نمراتreal، حالت max، نگاشت نمرات مات |
| `src/server/playService.ts` | موتور جدا و lazy، `go infinite`، تشخیص بستهٔ کاملMultipV، توقف پایداری/دستی/ایمنی |
| `src/server/index.ts` | endpointهای `/api/play/*` و توقف تحلیل عادی هنگام ورود |
| `web/app.ts` / `index.html` / `styles.css` | منوی مستقل، همان تخته، سه فلش با سبز=حرکت اجراشده |

هیچ گزینهٔ قدرت UCI و هیچ محدودیت عمق/زمان/Threads/Hash ارسال نمیشود؛ `LIVE_ANALYSIS_OPTIONS`، `MultiPV=3`، رنگ هدف، ذخیره/PGN/FEN و ساعت دستنخوردهاند.

### مرحله ۶.۱ — اصلاحات correctness و پایداری

| فایل | تغییر |
|---|---|
| `src/storage/analysisStore.ts` | `AnalysisMismatchError` و `analysisMismatchReason()`؛ عدم تطابق بهصورت داده گزارش میشود و deleteای وجود ندارد |
| `src/server/gameAnalysisService.ts` | اعتبارسنجی PGN قبل از لغو شغل، جداسازی `done`/`saved`، پاکسازی progress در مسیرهای خطا، ارسال history به موتور و پاکسازی cache بهازای شغل |
| `src/server/analysisService.ts` | چک توکن بعد از ثبت جستجو، دورانداختن موتور در صورت شکست بازگرداندن تنظیمات زنده، timeout مطلوبتر handshake و تزریق factory برای تست |
| `src/shared/types.ts` | فیلد `saved` در `AnalysisProgress` |
| `src/shared/clock.ts` | `createClockForSide()` برای PGN واردشده |
| `web/app.ts` / `web/styles.css` | هماهنگسازی تحلیل زنده با بورد/پیشنمایش، محافظ `requestSeq`، آپدیت موضعی progress، برچسب ساعت، دسترسپذیری موبایل و escape خطای موتور |
| `tests/analysis-correctness`, `analysis-service-race`, `ui-correctness` و تستهای الحاقی | پوشش مستقل تمام اصلاحات |

نسخه الگوریتم `4.2.0` و قالب رکوردهای ذخیرهشده تغییری نکردند؛ هیچ تحلیلی بهعلت خواندن یا عدم تطابق mode حذف نمیشود.

## وضعیت و کارهای باقیمانده (پس از مرحله ۶.۱)

- `src/classification/` و `src/storage/` پیاده و تست شدهاند؛ تحلیل بازی بهصورت real UCI ذخیره و بازیابی میشود.
- ساعت شطرنج، `termux-wake-lock` اختیاری و PWA قابلنصب در مرحله ۵ تکمیل و تست شدند.
- منبع افتتاحیه محلی برای اختصاص خودکار برچسب `book` وجود ندارد و عمداً اضافه نشد.
- بستهبندی APK با ابزار سبک موجود ممکن نیست (نبود JDK/Android SDK/Gradle/ابزار امضا). PWA جایگزین رسمی نصب است و APK آزمایشیای ارائه نشد.
- نصب PWA وابسته به بازدید اولیه از `http://127.0.0.1:8787` با کروم است تا Service Worker ثبت شود؛ پس از آن رابط آفلاین کار میکند و تحلیل فقط با سرور محلی زنده است.
