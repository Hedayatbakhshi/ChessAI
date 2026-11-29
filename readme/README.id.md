# Chess AI Analyzer

**Analisis dan permainan catur offline, didukung oleh mesin Stockfish lokal yang asli.**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

Tanpa API cloud, tanpa akun, tanpa CDN, tanpa font jarak jauh, dan tanpa mesin
simulasi. Setiap evaluasi berasal dari proses Stockfish di komputer Anda sendiri
melalui UCI; aturan catur berasal dari `chess.js`. Antarmukanya adalah PWA lokal
yang berfungsi di browser, di Termux, maupun di Android WebView.

![Chess AI Analyzer — analisis MultiPV langsung dengan panah di papan](../screenshots/desktop-analysis.png)

🌐 **Read in another language:** [فارسی](./README.fa.md) · [English](../README.md) · [العربية](./README.ar.md) · [বাংলা](./README.bn.md) · [Deutsch](./README.de.md) · [Español](./README.es.md) · [Français](./README.fr.md) · [हिन्दी](./README.hi.md) · [Bahasa Indonesia](./README.id.md) · [Italiano](./README.it.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Português](./README.pt.md) · [Русский](./README.ru.md) · [ไทย](./README.th.md) · [Türkçe](./README.tr.md) · [Українська](./README.uk.md) · [Tiếng Việt](./README.vi.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md)

## Mengapa Anda akan menyukainya

- **Mesin asli, kedalaman asli.** Analisis MultiPV langsung (3 baris terbaik), bilah
  evaluasi, panah langkah terbaik berwarna, pratinjau PV, kedalaman/skor/waktu, dan
  pencarian yang dapat dibatalkan melalui satu antrean mesin berurutan.
- **Bermain sesuai cara Anda.** Manusia vs manusia atau manusia vs mesin, warna dan
  tingkat kekuatan yang dapat dipilih, jam catur asli dengan increment, undo, dan restart.
- **Tinjau setiap langkah.** Analisis seluruh permainan mengklasifikasikan setiap langkah
  (terbaik, sangat baik, baik, ketidakakuratan, kesalahan, blunder, missed win, brilliant),
  menunjukkan akurasi kedua belah pihak, dan membandingkannya dengan langkah terbaik Stockfish.
- **Permainan Anda tetap milik Anda.** Simpan, ganti nama, putar ulang, lanjutkan, dan
  ekspor permainan sebagai PGN. Analisis di-cache per permainan dan dibatalkan saat
  permainan atau pengaturan mesin berubah.
- **Dibuat untuk layar kecil.** UI Persia RTL dan Inggris LTR, tema papan kayu, 12
  bidak SVG yang dihasilkan secara lokal, ruang kerja bertab, input sentuh/tarik, dan
  PWA offline yang dapat dipasang.

| Desktop | Seluler |
| --- | --- |
| ![Ruang kerja analisis di desktop](../screenshots/desktop-analysis.png) | ![Papan analisis di seluler](../screenshots/mobile-analysis.png) |

## Mulai cepat

Anda memerlukan [Bun](https://bun.sh) dan biner Stockfish. Docker tidak diperlukan.

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

Buka <http://127.0.0.1:8787> di browser Anda. Secara default server hanya terikat
ke `127.0.0.1` (`HOST` dan `PORT` dapat menggantinya).

Di Android/Termux:

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

Lalu buka `http://127.0.0.1:8787` di Chrome dan gunakan **Tambahkan ke layar utama**
untuk memasang PWA.

Perintah yang berguna:

```bash
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # live UCI checks against Stockfish
bun run build:web        # rebuild the UI bundle only
bun test                 # full test suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

### Penemuan mesin

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish`
→ Termux system path → `/usr/bin/stockfish` → `/usr/local/bin/stockfish` → `PATH`.
Deteksi tidak pernah menjalankan `which` melalui shell. Biner Stockfish yang dirilis
menyertakan jaringan NNUE, jadi tidak perlu file `.nnue` terpisah.

## Bagaimana semuanya terhubung

```
Browser / WebView ──HTTP──▶ Bun server (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA, RTL/LTR UI          /api/* + static files             UCI, one process,
   bundled app.js           serialised analysis queue         MultiPV search
```

Dua sambungan kecil menjaga logika yang sudah diuji tetap independen dari host-nya:

- `src/client/api.ts` adalah satu-satunya modul yang memanggil `/api/*`; modul ini
  dapat diganti dengan IPC Tauri.
- `EngineTransport` berbasis baris, sehingga proses lokal, jembatan JNI, maupun worker
  wasm dapat menggerakkan `UciEngine`.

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

| Endpoint | Tujuan |
| --- | --- |
| `GET /api/status` | path mesin, versi, dan status koneksi |
| `POST /api/analyze` / `POST /api/stop` | analisis MultiPV langsung / pembatalan |
| `POST /api/game-analysis/start` `status` `stop` | pekerjaan tinjauan seluruh permainan |
| `GET /api/games` `POST` | daftar / simpan permainan |
| `GET|PUT|PATCH|DELETE /api/games/:id` | muat / perbarui / ganti nama / hapus |
| `GET /api/games/:id/pgn` | ekspor PGN |
| `GET /api/games/:id/analysis` | tinjauan tersimpan dalam cache |
| `POST /api/pgn/import` | validasi dan impor PGN |
| `/api/play/*` | mode bermain melawan mesin |
| `/api/wake-lock/*` | wake lock Termux opsional |

Input UCI divalidasi di sisi server (posisi hanya FEN, field dibatasi, dan daftar
perintah yang diizinkan); input tidak valid mengembalikan 422. Coba `curl -sS http://127.0.0.1:8787/api/status`.

## Status platform

| Target | Status |
| --- | --- |
| Browser / PWA (server Bun) | Berfungsi; dapat dipasang, shell offline, mesin langsung via localhost |
| Termux / Android WebView | Berfungsi; wake lock bersifat opsional |
| Tauri 2 desktop | Backend terkompilasi dan perintahnya sudah diuji; menjalankan desktop end-to-end penuh belum diverifikasi |
| Standalone APK | Sedang dikerjakan; lihat [docs/ANDROID.md](../docs/ANDROID.md) |

## Dokumentasi

- [Arsitektur](../docs/ARCHITECTURE.md)
- [Catatan migrasi frontend](../docs/FRONTEND-MIGRATION.md)
- [Catatan build Android](../docs/ANDROID.md)
- [Aturan klasifikasi](../src/classification/README.md)
- [Format penyimpanan](../src/storage/README.md)
- [Internals server](../src/server/README.md)

## Batasan yang diketahui

- Tinjauan permainan yang belum disimpan hanya ada di memori.
- Permainan yang tersimpan tidak ditimpa langsung; hasil edit tinjauan tetap di memori sampai disimpan.
- Sidecar Windows belum dikemas; PWA adalah jalur pemasangan yang didukung.
- Aplikasi desktop belum diuji secara end to end; tangkapan layar UI di atas menunjukkan
  antarmuka browser/PWA.

## Lisensi

MIT — lihat [LICENSE](../LICENSE).
