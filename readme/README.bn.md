# Chess AI Analyzer

**অফলাইন দাবা বিশ্লেষণ ও খেলা, একটি প্রকৃত স্থানীয় Stockfish ইঞ্জিন দ্বারা চালিত।**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

কোনো ক্লাউড API নেই, কোনো অ্যাকাউন্ট নেই, কোনো CDN নেই, কোনো দূরবর্তী ফন্ট নেই এবং কোনো অনুকরণকৃত ইঞ্জিন নেই। প্রতিটি মূল্যায়ন আপনার নিজের মেশিনে UCI-র মাধ্যমে একটি Stockfish প্রক্রিয়া থেকে আসে; দাবার নিয়ম `chess.js` থেকে আসে। ইন্টারফেসটি একটি স্থানীয় PWA যা ব্রাউজারে, Termux-এ অথবা Android WebView-এ কাজ করে।

![Chess AI Analyzer — live MultiPV analysis with board arrows](../screenshots/desktop-analysis.png)

🌐 **Read in another language:** [فارسی](../README.md) · [English](./README.en.md) · [العربية](./README.ar.md) · [বাংলা](./README.bn.md) · [Deutsch](./README.de.md) · [Español](./README.es.md) · [Français](./README.fr.md) · [हिन्दी](./README.hi.md) · [Bahasa Indonesia](./README.id.md) · [Italiano](./README.it.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Português](./README.pt.md) · [Русский](./README.ru.md) · [ไทย](./README.th.md) · [Türkçe](./README.tr.md) · [Українська](./README.uk.md) · [Tiếng Việt](./README.vi.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md)

## কেন আপনি এটি পছন্দ করবেন

- **প্রকৃত ইঞ্জিন, প্রকৃত গভীরতা।** লাইভ MultiPV বিশ্লেষণ (শীর্ষ 3টি লাইন), মূল্যায়ন বার, সেরা চালের রাঙানো তীর, PV প্রিভিউ, গভীরতা/স্কোর/সময় এবং একটি একক ক্রমিক ইঞ্জিন সারিতে বাতিলযোগ্য অনুসন্ধান।
- **নিজের মতো করে খেলুন।** মানুষ বনাম মানুষ অথবা মানুষ বনাম ইঞ্জিন, নির্বাচনযোগ্য রঙ ও শক্তির মাত্রা, বৃদ্ধিসহ প্রকৃত দাবা ঘড়ি, পূর্বাবস্থা ও পুনরায় শুরু।
- **প্রতিটি চাল পর্যালোচনা করুন।** পুরো খেলার বিশ্লেষণ প্রতিটি চালকে শ্রেণীবদ্ধ করে (সেরা, চমৎকার, ভালো, অযথাযথ, ভুল, মারাত্মক ভুল, মিস করা জয়, অসাধারণ), উভয় পক্ষের নিখুঁততা দেখায় এবং Stockfish-এর সেরা চালের সাথে তুলনা করে।
- **আপনার খেলা আপনারই থাকে।** খেলা সংরক্ষণ, নাম বদল, পুনঃপ্রদর্শন, পুনরায় শুরু এবং PGN হিসেবে রপ্তানি করুন। বিশ্লেষণ প্রতি খেলার জন্য ক্যাশে করা হয় এবং খেলা বা ইঞ্জিন সেটিংস বদলালে অবৈধ হয়ে যায়।
- **ছোট পর্দার জন্য তৈরি।** RTL ফার্সি ও LTR ইংরেজি UI, কাঠের বোর্ড থিম, ১২টি স্থানীয়ভাবে তৈরি SVG গুটি, ট্যাবযুক্ত কর্মক্ষেত্র, স্পর্শ/টান ইনপুট এবং ইনস্টলযোগ্য অফলাইন PWA।

| ডেস্কটপ | মোবাইল |
| --- | --- |
| ![Analysis workspace on desktop](../screenshots/desktop-analysis.png) | ![Analysis board on mobile](../screenshots/mobile-analysis.png) |

## দ্রুত শুরু

আপনার [Bun](https://bun.sh) এবং একটি Stockfish বাইনারি দরকার। Docker প্রয়োজন নেই।

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

<http://127.0.0.1:8787> আপনার ব্রাউজারে খুলুন। সার্ভার ডিফল্টভাবে শুধু `127.0.0.1`-এ আবদ্ধ হয় (`HOST` ও `PORT` দিয়ে বদলানো যায়)।

Android/Termux-এ:

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

তারপর Chrome-এ `http://127.0.0.1:8787` খুলুন এবং PWA ইনস্টল করতে **হোম স্ক্রিনে যোগ করুন** ব্যবহার করুন।

উপযোগী কমান্ড:

```bash
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # live UCI checks against Stockfish
bun run build:web        # rebuild the UI bundle only
bun test                 # full test suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

### ইঞ্জিন আবিষ্কার

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish` → Termux system path → `/usr/bin/stockfish` → `/usr/local/bin/stockfish` → `PATH`.
আবিষ্কার কখনো শেলে `which` চালায় না। প্রকাশিত Stockfish বাইনারি তার NNUE নেটওয়ার্ক অন্তর্ভুক্ত করে, তাই আলাদা `.nnue` ফাইলের প্রয়োজন নেই।

## এটি কীভাবে একসাথে কাজ করে

```
Browser / WebView ──HTTP──▶ Bun server (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA, RTL/LTR UI          /api/* + static files             UCI, one process,
   bundled app.js           serialised analysis queue         MultiPV search
```

দুটি ছোট সীম রেখা পরীক্ষিত যুক্তিকে তার হোস্ট থেকে স্বাধীন রাখে:

- `src/client/api.ts` হলো একমাত্র মডিউল যা `/api/*` কল করে; এটি Tauri IPC দিয়ে বদলানো যায়।
- `EngineTransport` লাইন-ভিত্তিক, তাই একটি স্থানীয় প্রক্রিয়া, JNI ব্রিজ অথবা wasm worker — সবাই `UciEngine` চালাতে পারে।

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

| এন্ডপয়েন্ট | উদ্দেশ্য |
| --- | --- |
| `GET /api/status` | ইঞ্জিন পথ, সংস্করণ ও সংযোগ অবস্থা |
| `POST /api/analyze` / `POST /api/stop` | লাইভ MultiPV বিশ্লেষণ / বাতিল |
| `POST /api/game-analysis/start` `status` `stop` | পুরো খেলার পর্যালোচনা কাজ |
| `GET /api/games` `POST` | খেলা তালিকা / সংরক্ষণ |
| `GET|PUT|PATCH|DELETE /api/games/:id` | লোড / আপডেট / নাম বদল / মুছে ফেলা |
| `GET /api/games/:id/pgn` | PGN রপ্তানি |
| `GET /api/games/:id/analysis` | ক্যাশে করা পর্যালোচনা |
| `POST /api/pgn/import` | PGN যাচাই ও আমদানি |
| `/api/play/*` | ইঞ্জিন খেলার মোড |
| `/api/wake-lock/*` | ঐচ্ছিক Termux wake lock |

UCI ইনপুট সার্ভার-পাশে যাচাই করা হয় (শুধু FEN অবস্থান, সীমাবদ্ধ ফিল্ড ও কমান্ড হোয়াইটলিস্ট); অবৈধ ইনপুট 422 ফেরত দেয়। চেষ্টা করুন `curl -sS http://127.0.0.1:8787/api/status`।

## প্ল্যাটফর্ম অবস্থা

| লক্ষ্য | অবস্থা |
| --- | --- |
| Browser / PWA (Bun server) | কাজ করে; ইনস্টলযোগ্য, অফলাইন শেল, localhost-এর মাধ্যমে লাইভ ইঞ্জিন |
| Termux / Android WebView | কাজ করে; wake lock ঐচ্ছিক |
| Tauri 2 desktop | ব্যাকএন্ড কম্পাইল হয় এবং তার কমান্ড পরীক্ষিত; সম্পূর্ণ এন্ড-টু-এন্ড ডেস্কটপ রান এখনো যাচাই করা হয়নি |
| Standalone APK | চলছে; [docs/ANDROID.md](../docs/ANDROID.md) দেখুন |

## ডকুমেন্টেশন

- [Architecture](../docs/ARCHITECTURE.md)
- [Frontend migration notes](../docs/FRONTEND-MIGRATION.md)
- [Android build notes](../docs/ANDROID.md)
- [Classification rules](../src/classification/README.md)
- [Storage format](../src/storage/README.md)
- [Server internals](../src/server/README.md)

## পরিচিত সীমাবদ্ধতা

- অসংরক্ষিত খেলার পর্যালোচনা শুধু মেমরিতেই থাকে।
- সংরক্ষিত খেলা একই জায়গায় ওভাররাইট করা হয় না; পর্যালোচনার সম্পাদনা সংরক্ষণ না করা পর্যন্ত মেমরিতে থাকে।
- Windows sidecar এখনো প্যাকেজ করা হয়নি; PWA-ই সমর্থিত ইনস্টল পথ।
- ডেস্কটপ অ্যাপ এন্ড-টু-এন্ড চালানো হয়নি; উপরের UI স্ক্রিনশটগুলো ব্রাউজার/PWA ইন্টারফেস দেখায়।

## লাইসেন্স

MIT — [LICENSE](../LICENSE) দেখুন।
