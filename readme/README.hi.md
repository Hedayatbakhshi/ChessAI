# Chess AI Analyzer

**ऑफ़लाइन शतरंज विश्लेषण और खेल, जो एक वास्तविक स्थानीय Stockfish इंजन द्वारा संचालित है।**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

कोई क्लाउड API, कोई खाता, कोई CDN, कोई दूरस्थ फ़ॉन्ट और कोई नकली इंजन नहीं। हर मूल्यांकन
UCI के माध्यम से आपके अपने कंप्यूटर पर चलने वाली Stockfish प्रक्रिया से आता है; शतरंज
के नियम `chess.js` से आते हैं। इंटरफ़ेस एक स्थानीय PWA है जो ब्राउज़र, Termux या Android
WebView में काम करता है।

![Chess AI Analyzer — लाइव MultiPV विश्लेषण, बोर्ड पर तीरों के साथ](../screenshots/desktop-analysis.png)

🌐 **Read in another language:** [فارسی](./README.fa.md) · [English](../README.md) · [العربية](./README.ar.md) · [বাংলা](./README.bn.md) · [Deutsch](./README.de.md) · [Español](./README.es.md) · [Français](./README.fr.md) · [हिन्दी](./README.hi.md) · [Bahasa Indonesia](./README.id.md) · [Italiano](./README.it.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Português](./README.pt.md) · [Русский](./README.ru.md) · [ไทย](./README.th.md) · [Türkçe](./README.tr.md) · [Українська](./README.uk.md) · [Tiếng Việt](./README.vi.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md)

## आपको यह क्यों पसंद आएगा

- **वास्तविक इंजन, वास्तविक गहराई।** लाइव MultiPV विश्लेषण (शीर्ष 3 लाइनें), मूल्यांकन बार,
  रंगीन बेहतर-चाल तीर, PV प्रीव्यू, गहराई/स्कोर/समय, और एक क्रमबद्ध इंजन कतार के माध्यम से
  रद्द करने योग्य खोजें।
- **अपने तरीके से खेलें।** मनुष्य बनाम मनुष्य या मनुष्य बनाम इंजन, चुनने योग्य रंग और
  कौशल स्तर, वृद्धि (increment) के साथ वास्तविक शतरंज घड़ियाँ, पूर्ववत और पुनः आरंभ।
- **हर चाल की समीक्षा करें।** पूरा खेल विश्लेषण हर चाल को वर्गीकृत करता है (बेहतर,
  उत्कृष्ट, अच्छी, अशुद्धि, गलती, भूल, मिस विन, ब्रिलियंट), दोनों पक्षों की सटीकता दिखाता है,
  और Stockfish की बेहतरीन चाल से तुलना करता है।
- **आपके खेल आपके ही रहें।** खेल सहेजें, नाम बदलें, दोबारा चलाएँ, फिर से शुरू करें और
  PGN के रूप में निर्यात करें। विश्लेषण प्रति खेल कैश किया जाता है और खेल या इंजन
  सेटिंग बदलने पर अमान्य हो जाता है।
- **छोटे स्क्रीन के लिए बना।** RTL फ़ारसी और LTR अंग्रेज़ी UI, लकड़ी के बोर्ड थीम,
  12 स्थानीय रूप से उत्पन्न SVG मूर्तियाँ, टैब वाला वर्कस्पेस, टच/ड्रैग इनपुट, और एक
  इंस्टॉल करने योग्य ऑफ़लाइन PWA।

| डेस्कटॉप | मोबाइल |
| --- | --- |
| ![डेस्कटॉप पर विश्लेषण वर्कस्पेस](../screenshots/desktop-analysis.png) | ![मोबाइल पर विश्लेषण बोर्ड](../screenshots/mobile-analysis.png) |

## त्वरित शुरुआत

[Bun](https://bun.sh) और एक Stockfish बाइनरी की आवश्यकता है। Docker की आवश्यकता नहीं है।

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

<http://127.0.0.1:8787> को अपने ब्राउज़र में खोलें। सर्वर डिफ़ॉल्ट रूप से केवल
`127.0.0.1` से जुड़ता है (`HOST` और `PORT` इसे बदल सकते हैं)।

Android/Termux पर:

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

फिर Chrome में `http://127.0.0.1:8787` खोलें और PWA इंस्टॉल करने के लिए
**होम स्क्रीन में जोड़ें** का उपयोग करें।

उपयोगी कमांड:

```bash
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # live UCI checks against Stockfish
bun run build:web        # rebuild the UI bundle only
bun test                 # full test suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

### इंजन खोज

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish`
→ Termux system path → `/usr/bin/stockfish` → `/usr/local/bin/stockfish` → `PATH`।
पता लगाने में कभी `which` को शेल से नहीं चलाया जाता। जारी किया गया Stockfish बाइनरी
अपना NNUE नेटवर्क स्वयं समाहित करता है, इसलिए अलग `.nnue` फ़ाइल की आवश्यकता नहीं है।

## यह सब कैसे जुड़ता है

```
Browser / WebView ──HTTP──▶ Bun server (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA, RTL/LTR UI          /api/* + static files             UCI, one process,
   bundled app.js           serialised analysis queue         MultiPV search
```

दो छोटे इंटरफ़ेस परीक्षित लॉजिक को उसके होस्ट से स्वतंत्र रखते हैं:

- `src/client/api.ts` एकमात्र ऐसा मॉड्यूल है जो `/api/*` को कॉल करता है; इसे Tauri IPC
  से बदला जा सकता है।
- `EngineTransport` लाइन-आधारित है, इसलिए एक स्थानीय प्रक्रिया, JNI ब्रिज या wasm
  वर्कर सभी `UciEngine` को चला सकते हैं।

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

| एंडपॉइंट | उद्देश्य |
| --- | --- |
| `GET /api/status` | इंजन पथ, संस्करण और कनेक्शन स्थिति |
| `POST /api/analyze` / `POST /api/stop` | लाइव MultiPV विश्लेषण / रद्द करना |
| `POST /api/game-analysis/start` `status` `stop` | पूरे खेल की समीक्षा का कार्य |
| `GET /api/games` `POST` | खेलों की सूची / सहेजना |
| `GET|PUT|PATCH|DELETE /api/games/:id` | लोड / अद्यतन / नाम बदलें / हटाएँ |
| `GET /api/games/:id/pgn` | PGN निर्यात |
| `GET /api/games/:id/analysis` | कैश की गई समीक्षा |
| `POST /api/pgn/import` | PGN का मान्यकरण और आयात |
| `/api/play/*` | इंजन के साथ खेलने का मोड |
| `/api/wake-lock/*` | वैकल्पिक Termux wake lock |

UCI इनपुट सर्वर पर मान्य किया जाता है (केवल FEN वाली स्थितियाँ, सीमित फ़ील्ड और सफ़ेद
सूची); अमान्य इनपुट 422 लौटाता है। `curl -sS http://127.0.0.1:8787/api/status` आज़माएँ।

## प्लेटफ़ॉर्म स्थिति

| लक्ष्य | स्थिति |
| --- | --- |
| ब्राउज़र / PWA (Bun सर्वर) | काम करता है; इंस्टॉल करने योग्य, ऑफ़लाइन शेल, localhost के माध्यम से लाइव इंजन |
| Termux / Android WebView | काम करता है; wake lock वैकल्पिक है |
| Tauri 2 डेस्कटॉप | बैक एंड कंपाइल होता है और उसके कमांड परीक्षित हैं; पूर्ण एंड-टू-एंड डेस्कटॉप रन अभी सत्यापित नहीं हुआ |
| स्टैंडअलोन APK | प्रगति में; [docs/ANDROID.md](../docs/ANDROID.md) देखें |

## दस्तावेज़ीकरण

- [आर्किटेक्चर](../docs/ARCHITECTURE.md)
- [फ़्रंटएंड माइग्रेशन नोट्स](../docs/FRONTEND-MIGRATION.md)
- [Android बिल्ड नोट्स](../docs/ANDROID.md)
- [वर्गीकरण नियम](../src/classification/README.md)
- [स्टोरेज फ़ॉर्मैट](../src/storage/README.md)
- [सर्वर इंटर्नल्स](../src/server/README.md)

## ज्ञात सीमाएँ

- बिना सहेजे गए खेल की समीक्षा केवल मेमोरी में रहती है।
- सहेजे गए खेलों को उसी जगह ओवरराइट नहीं किया जाता; समीक्षा में किए गए बदलाव सहेजे जाने तक मेमोरी में रहते हैं।
- Windows sidecar अभी पैक नहीं किया गया है; PWA ही समर्थित इंस्टॉल मार्ग है।
- डेस्कटॉप ऐप का एंड-टू-एंड परीक्षण नहीं हुआ है; ऊपर दिए गए UI स्क्रीनशॉट
  ब्राउज़र/PWA इंटरफ़ेस दिखाते हैं।

## लाइसेंस

MIT — [LICENSE](../LICENSE) देखें।
