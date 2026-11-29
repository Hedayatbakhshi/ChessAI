# Chess AI Analyzer

**การวิเคราะห์และเล่นหมากรุกแบบออฟไลน์ ขับเคลื่อนด้วยเครื่องยนต์ Stockfish จริงที่ทำงานในเครื่อง**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

ไม่มี cloud API ไม่มีบัญชี ไม่มี CDN ไม่มีฟอนต์จากระยะไกล และไม่มีเครื่องยนต์จำลอง ทุกการประเมินมาจากกระบวนการ Stockfish บนเครื่องของคุณผ่าน UCI กฎหมากรุกมาจาก `chess.js` อินเทอร์เฟซเป็น PWA แบบภายในเครื่องที่ทำงานในเบราว์เซอร์ ใน Termux หรือใน WebView ของ Android

![Chess AI Analyzer — การวิเคราะห์ MultiPV แบบสดพร้อมลูกศรบนกระดาน](../screenshots/desktop-analysis.png)

🌐 **Read in another language:** [فارسی](../README.md) · [English](./README.en.md) · [العربية](./README.ar.md) · [বাংলা](./README.bn.md) · [Deutsch](./README.de.md) · [Español](./README.es.md) · [Français](./README.fr.md) · [हिन्दी](./README.hi.md) · [Bahasa Indonesia](./README.id.md) · [Italiano](./README.it.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Português](./README.pt.md) · [Русский](./README.ru.md) · [ไทย](./README.th.md) · [Türkçe](./README.tr.md) · [Українська](./README.uk.md) · [Tiếng Việt](./README.vi.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md)

## เหตุผลที่คุณจะชอบ

- **เครื่องยนต์จริง ความลึกจริง** การวิเคราะห์ MultiPV แบบสด (3 แนวบนสุด) แถบการประเมิน ลูกศรสีสำหรับเดอกที่ดีที่สุด ตัวอย่าง PV ความลึก/คะแนน/เวลา และการค้นหาที่ยกเลิกได้ผ่านคิวเครื่องยนต์เดียวแบบเรียงลำดับ
- **เล่นตามแบบที่คุณต้องการ** มนุษย์กับมนุษย์ หรือมนุษย์กับเครื่องยนต์ เลือกสีและระดับความแข็งแกร่งได้ นาฬิกาหมากรุกจริงพร้อมเวลาเพิ่ม (increment) เลิกทำ และเริ่มใหม่
- **ทบทวนทุกเดอก** การวิเคราะห์ตลอดเกมจะจัดประเภทแต่ละเดอก (ดีที่สุด, ยอดเยี่ยม, ดี, ความไม่แม่นยำ, ความผิดพลาด, ความผิดพลาดร้ายแรง, พลาดโอกาสชนะ, อัจฉริยะ) แสดงความแม่นยำของทั้งสองฝ่าย และเปรียบเทียบกับเดอกที่ดีที่สุดของ Stockfish
- **เกมของคุณเป็นของคุณ** บันทึก เปลี่ยนชื่อ เล่นซ้ำ ดำเนินการต่อ และส่งออกเกมเป็น PGN การวิเคราะห์ถูกเก็บแคชต่อเกม และจะหมดอายุเมื่อเปลี่ยนเกมหรือการตั้งค่าเครื่องยนต์
- **ทำมาสำหรับหน้าจอเล็ก** อินเทอร์เฟซ RTL ภาษาเปอร์เซียและ LTR ภาษาอังกฤษ ชุดรูปแบบกระดานไม้ ชิ้นหมากรุก SVG จำนวน 12 ชิ้นที่สร้างขึ้นในเครื่อง พื้นที่ทำงานแบบแท็บ การป้อนด้วยการแตะ/ลาก และ PWA แบบออฟไลน์ที่ติดตั้งได้

| เดสก์ท็อป | มือถือ |
| --- | --- |
| ![พื้นที่วิเคราะห์บนเดสก์ท็อป](../screenshots/desktop-analysis.png) | ![กระดานวิเคราะห์บนมือถือ](../screenshots/mobile-analysis.png) |

## เริ่มต้นอย่างรวดเร็ว

คุณต้องมี [Bun](https://bun.sh) และไฟล์ปฏิบัติการของ Stockfish ไม่จำเป็นต้องใช้ Docker

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

เปิด <http://127.0.0.1:8787> ในเบราว์เซอร์ เซิร์ฟเวอร์ผูกกับ `127.0.0.1` เท่านั้นตามค่าเริ่มต้น (`HOST` และ `PORT` สามารถเปลี่ยนได้)

บน Android/Termux:

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

จากนั้นเปิด `http://127.0.0.1:8787` ใน Chrome และใช้ **เพิ่มไปยังหน้าจอหลัก** เพื่อติดตั้ง PWA

คำสั่งที่มีประโยชน์:

```bash
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # live UCI checks against Stockfish
bun run build:web        # rebuild the UI bundle only
bun test                 # full test suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

### การค้นหาเครื่องยนต์

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish` → system path ของ Termux → `/usr/bin/stockfish` → `/usr/local/bin/stockfish` → `PATH` การตรวจจับไม่เคยเรียก `which` ผ่านเชลล์ ไบนารี Stockfish ที่วางจำหน่ายฝังเครือข่าย NNUE ไว้ จึงไม่จำเป็นต้องมีไฟล์ `.nnue` แยกต่างหาก

## โครงสร้างโดยรวม

```
Browser / WebView ──HTTP──▶ Bun server (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA, RTL/LTR UI          /api/* + static files             UCI, one process,
   bundled app.js           serialised analysis queue         MultiPV search
```

รอยต่อเล็ก ๆ สองจุดทำให้ตรรกะที่ผ่านการทดสอบเป็นอิสระจากสภาพแวดล้อมที่รัน:

- `src/client/api.ts` เป็นโมดูลเดียวที่เรียก `/api/*` สามารถเปลี่ยนเป็น IPC ของ Tauri ได้
- `EngineTransport` เป็นแบบตามบรรทัด ดังนั้นกระบวนการในเครื่อง สะพาน JNI หรือ wasm worker ล้วนขับเคลื่อน `UciEngine` ได้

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

| Endpoint | จุดประสงค์ |
| --- | --- |
| `GET /api/status` | เส้นทางเครื่องยนต์ เวอร์ชัน และสถานะการเชื่อมต่อ |
| `POST /api/analyze` / `POST /api/stop` | การวิเคราะห์ MultiPV แบบสด / ยกเลิก |
| `POST /api/game-analysis/start` `status` `stop` | งานทบทวนตลอดเกม |
| `GET /api/games` `POST` | แสดงรายการ / บันทึกเกม |
| `GET|PUT|PATCH|DELETE /api/games/:id` | โหลด / อัปเดต / เปลี่ยนชื่อ / ลบ |
| `GET /api/games/:id/pgn` | ส่งออก PGN |
| `GET /api/games/:id/analysis` | การทบทวนที่เก็บแคชไว้ |
| `POST /api/pgn/import` | ตรวจสอบและนำเข้า PGN |
| `/api/play/*` | โหมดเล่นกับเครื่องยนต์ |
| `/api/wake-lock/*` | การล็อกไม่ให้หลับของ Termux แบบเลือกได้ |

ข้อมูลนำเข้า UCI ได้รับการตรวจสอบฝั่งเซิร์ฟเวอร์ (เฉพาะตำแหน่ง FEN ช่องข้อมูลมีขอบเขต และรายการคำสั่งที่อนุญาต) ข้อมูลที่ไม่ถูกต้องจะคืนค่า 422 ลองใช้ `curl -sS http://127.0.0.1:8787/api/status`

## สถานะแพลตฟอร์ม

| เป้าหมาย | สถานะ |
| --- | --- |
| Browser / PWA (Bun server) | ใช้งานได้ ติดตั้งได้ เปลือกแบบออฟไลน์ เครื่องยนต์แบบสดผ่าน localhost |
| Termux / Android WebView | ใช้งานได้ การล็อกไม่ให้หลับเป็นแบบเลือกได้ |
| Tauri 2 desktop | แบ็กเอนด์คอมไพล์ได้และคำสั่งต่าง ๆ ได้รับการทดสอบ แต่ยังไม่ได้ตรวจสอบการรันบนเดสก์ท็อปแบบครบวงจร |
| Standalone APK | กำลังพัฒนา ดู [docs/ANDROID.md](../docs/ANDROID.md) |

## เอกสาร

- [สถาปัตยกรรม](../docs/ARCHITECTURE.md)
- [บันทึกการย้าย frontend](../docs/FRONTEND-MIGRATION.md)
- [บันทึกการสร้างสำหรับ Android](../docs/ANDROID.md)
- [กฎการจัดประเภท](../src/classification/README.md)
- [รูปแบบการจัดเก็บ](../src/storage/README.md)
- [รายละเอียดภายในเซิร์ฟเวอร์](../src/server/README.md)

## ข้อจำกัดที่ทราบ

- การทบทวนเกมที่ยังไม่ได้บันทึกอยู่ในหน่วยความจำเท่านั้น
- เกมที่บันทึกแล้วไม่ได้เขียนทับในตำแหน่งเดิม การแก้ไขการทบทวนจะอยู่ในหน่วยความจำจนกว่าจะบันทึก
- ยังไม่ได้แพ็ก sidecar สำหรับ Windows PWA เป็นช่องทางการติดตั้งที่รองรับ
- ยังไม่ได้ทดสอบแอปเดสก์ท็อปแบบครบวงจร ภาพหน้าจอด้านบนแสดงอินเทอร์เฟซของเบราว์เซอร์/PWA

## สิทธิ์การใช้งาน

MIT — ดู [LICENSE](../LICENSE).
