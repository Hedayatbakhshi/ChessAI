# Chess AI Analyzer

**تحليل ولعب شطرنج دون اتصال بالإنترنت، مدعوم بمحرك Stockfish حقيقي محلي.**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

لا توجد واجهة برمجة تطبيقات سحابية، ولا حساب، ولا CDN، ولا خطوط بعيدة، ولا محرك محاكى. كل تقييم يأتي من عملية Stockfish على جهازك عبر UCI؛ وقواعد الشطرنج من `chess.js`. الواجهة هي تطبيق PWA محلي يعمل في المتصفح أو في Termux أو في WebView على Android.

![Chess AI Analyzer — live MultiPV analysis with board arrows](../screenshots/desktop-analysis.png)

🌐 **Read in another language:** [فارسی](./README.fa.md) · [English](../README.md) · [العربية](./README.ar.md) · [বাংলা](./README.bn.md) · [Deutsch](./README.de.md) · [Español](./README.es.md) · [Français](./README.fr.md) · [हिन्दी](./README.hi.md) · [Bahasa Indonesia](./README.id.md) · [Italiano](./README.it.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Português](./README.pt.md) · [Русский](./README.ru.md) · [ไทย](./README.th.md) · [Türkçe](./README.tr.md) · [Українська](./README.uk.md) · [Tiếng Việt](./README.vi.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md)

## لماذا ستحبه

- **محرك حقيقي، وعمق حقيقي.** تحليل MultiPV مباشر (أفضل 3 خطوط)، وشريط تقييم، وأسهم ملوّنة لأفضل النقلات، ومعاينات PV، والعمق/النقاط/الوقت، وعمليات بحث قابلة للإلغاء عبر قائمة انتظار محرك واحدة متسلسلة.
- **العب بطريقتك.** إنسان ضد إنسان أو إنسان ضد محرك، وألوان ومستويات قوة قابلة للاختيار، وساعات شطرنج حقيقية مع الزيادة، والتراجع وإعادة التشغيل.
- **راجع كل نقلة.** يحلّل التحليل الكامل للعبة كل نقلة (الأفضل، ممتازة، جيدة، غير دقيقة، خطأ، خطأ فادح، فرصة ضائعة، رائعة)، ويُظهر الدقة لكلا الجانبين، ويقارن بأفضل نقلة لـ Stockfish.
- **ألعابك تبقى لك.** احفظ وأعد تسمية وأعد تشغيل واستأنف وصدّر الألعاب بصيغة PGN. يُخزَّن التحليل مؤقتاً لكل لعبة ويُبطل عند تغيير اللعبة أو إعدادات المحرك.
- **مصمَّم للشاشات الصغيرة.** واجهة فارسية من اليمين إلى اليسار وإنجليزية من اليسار إلى اليمين، وثيمات رقعة خشبية، و12 قطعة SVG مولّدة محلياً، ومساحة عمل بتبويبات، وإدخال باللمس/السحب، وPWA قابل للتثبيت دون اتصال.

| سطح المكتب | الهاتف |
| --- | --- |
| ![Analysis workspace on desktop](../screenshots/desktop-analysis.png) | ![Analysis board on mobile](../screenshots/mobile-analysis.png) |

## البدء السريع

تحتاج إلى [Bun](https://bun.sh) وملف تنفيذي لـ Stockfish. لا حاجة إلى Docker.

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

افتح <http://127.0.0.1:8787> في متصفحك. الخادم يرتبط بـ `127.0.0.1` فقط بشكل افتراضي (يمكن تجاوز ذلك عبر `HOST` و `PORT`).

على Android/Termux:

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

ثم افتح `http://127.0.0.1:8787` في Chrome واستخدم **إضافة إلى الشاشة الرئيسية** لتثبيت تطبيق PWA.

أوامر مفيدة:

```bash
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # live UCI checks against Stockfish
bun run build:web        # rebuild the UI bundle only
bun test                 # full test suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

### اكتشاف المحرك

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish` → Termux system path → `/usr/bin/stockfish` → `/usr/local/bin/stockfish` → `PATH`.
لا يلجأ الاكتشاف إلى تنفيذ `which` عبر الصدفة. يتضمّن ملف Stockfish الصادر شبكة NNUE الخاصة به، لذا لا حاجة إلى ملف `.nnue` منفصل.

## كيف يتكامل ككل

```
Browser / WebView ──HTTP──▶ Bun server (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA, RTL/LTR UI          /api/* + static files             UCI, one process,
   bundled app.js           serialised analysis queue         MultiPV search
```

خطّان صغيران يبقيان المنطق المُختبر مستقلاً عن بيئة استضافته:

- `src/client/api.ts` هو الوحدة الوحيدة التي تستدعي `/api/*`؛ ويمكن استبدالها بـ Tauri IPC.
- `EngineTransport` يعتمد على الأسطر، لذا يمكن لعملية محلية أو جسر JNI أو عامل wasm أن تقود `UciEngine` جميعها.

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

## واجهة HTTP API

| Endpoint | الغرض |
| --- | --- |
| `GET /api/status` | مسار المحرك، والإصدار، وحالة الاتصال |
| `POST /api/analyze` / `POST /api/stop` | تحليل MultiPV مباشر / إلغاء |
| `POST /api/game-analysis/start` `status` `stop` | مهمة مراجعة كاملة للعبة |
| `GET /api/games` `POST` | عرض / حفظ الألعاب |
| `GET|PUT|PATCH|DELETE /api/games/:id` | تحميل / تحديث / إعادة تسمية / حذف |
| `GET /api/games/:id/pgn` | تصدير PGN |
| `GET /api/games/:id/analysis` | مراجعة مخزّنة مؤقتاً |
| `POST /api/pgn/import` | التحقق من PGN واستيراده |
| `/api/play/*` | وضع اللعب ضد المحرك |
| `/api/wake-lock/*` | قفل إيقاظ Termux اختياري |

يتم التحقق من إدخال UCI على الخادم (مواقع FEN فقط، وحقول محدّدة بحدود، وقائمة بيضاء بالأوامر)؛ والإدخال غير الصالح يُعيد 422. جرّب `curl -sS http://127.0.0.1:8787/api/status`.

## حالة المنصات

| الهدف | الحالة |
| --- | --- |
| Browser / PWA (Bun server) | يعمل؛ قابل للتثبيت، وهيكل دون اتصال، ومحرك مباشر عبر localhost |
| Termux / Android WebView | يعمل؛ قفل الإيقاظ اختياري |
| Tauri 2 desktop | الخلفية تُترجم وأوامرها مُختبرة؛ ولم يتم بعد التحقق من تشغيل سطح المكتب كاملاً من طرف إلى طرف |
| Standalone APK | قيد التطوير؛ انظر [docs/ANDROID.md](../docs/ANDROID.md) |

## التوثيق

- [Architecture](../docs/ARCHITECTURE.md)
- [Frontend migration notes](../docs/FRONTEND-MIGRATION.md)
- [Android build notes](../docs/ANDROID.md)
- [Classification rules](../src/classification/README.md)
- [Storage format](../src/storage/README.md)
- [Server internals](../src/server/README.md)

## قيود معروفة

- مراجعة لعبة غير محفوظة تبقى في الذاكرة فقط.
- لا تُستبدل الألعاب المحفوظة في مكانها؛ بل تبقى تعديلات المراجعة في الذاكرة حتى تُحفظ.
- لم يتم تضمين المكوّن المرافق لنظام Windows بعد؛ PWA هي مسار التثبيت المدعوم.
- لم يتم اختبار تطبيق سطح المكتب من طرف إلى طرف؛ لقطات الواجهة أعلاه تُظهر واجهة المتصفح/PWA.

## الترخيص

MIT — انظر [LICENSE](../LICENSE).
