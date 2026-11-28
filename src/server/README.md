# server — سرور محلی Bun (مرحله ۵)

سرور محلی Bun روی `127.0.0.1:8787`؛ فایلهای `web/` را سرو میکند و API تحلیل، بازیها و Wake Lock را ارائه میدهد.

| فایل | مسئولیت |
|---|---|
| `index.ts` | نقطه ورود سرور، مسیریابی API، سرو فایلهای ثابت (شامل منیفست و آیکون PWA)، نرمالسازی clock هنگام ذخیره و آزادسازی Wake Lock موقع خروج |
| `analysisService.ts` | تک فرآیند Stockfish، صف سریال، لغو جستجو و تنظیمات زنده `MultiPV=3` |
| `gameAnalysisService.ts` | تحلیل حرکت به حرکت با `jobId`، progress و لغو |
| `wakeLock.ts` | پوشش اختیاری `termux-wake-lock` / `termux-wake-unlock`، fail-safe و idempotent |

## APIها

| Endpoint | کار |
|---|---|
| `GET /api/status` | وضعیت موتور و مسیر باینری |
| `POST /api/analyze` / `POST /api/stop` | تحلیل زنده و لغو |
| `GET|POST /api/games` | فهرست و ذخیره بازی (`playerColor` و `clock` اختیاریاند و در امضا شرکت نمیکنند) |
| `GET|DELETE /api/games/:id` | دریافت و حذف بازی |
| `GET /api/games/:id/pgn` | صدور PGN |
| `GET /api/games/:id/analysis` | تحلیل ذخیرهشده و معتبر |
| `POST /api/pgn/import` | اعتبارسنجی PGN |
| `GET|POST /api/game-analysis/*` | تنظیمات، آغاز، وضعیت، توقف و نتیجه تحلیل بازی |
| `GET /api/wake-lock/status` | وضعیت ابزار و قفل فعلی |
| `POST /api/wake-lock/acquire` | فعالسازی اختیاری قفل بیداری |
| `POST /api/wake-lock/release` | آزادسازی قفل |

تمام درخواستها محلیاند و هیچ API خارجی وجود ندارد. مسیرهای `/api/*` توسط Service Worker cache نمیشوند تا تحلیل Stockfish همیشه زنده بماند.

## Wake Lock

`wakeLock.ts` هیچ فرمانی را هنگام بارگذاری اجرا نمیکند؛ فقط `lookup()` مسیرها را پیدا میکند. `acquire()`/`release()` هر کدام حداکثر یک فرمان شناختهشده را با `spawnSync` کوتاه اجرا میکنند. نبود ابزار، خطای فرمان یا Throw شدن runner بهصورت `{ ok: true, held: false, ... }` بازگردانده میشود و تحلیل متوقف نمیشود. قفل فقط هنگام تحلیل طولانی بازی و با فعالسازی صریح کاربر درخواست میشود و هنگام اتمام/توقف/خطا و خروج از سرور آزاد میشود.
