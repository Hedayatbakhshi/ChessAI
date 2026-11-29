# Chess AI Analyzer

**離線西洋棋分析與對弈，由真正的本地 Stockfish 引擎驅動。**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

沒有雲端 API、沒有帳號、沒有 CDN、沒有遠端字型，也沒有模擬引擎。每一次
評估都來自您自己機器上透過 UCI 執行的 Stockfish 處理程序；西洋棋規則來自
`chess.js`。介面是一個本地 PWA，可在瀏覽器、Termux 或 Android WebView 中執行。

![Chess AI Analyzer — 附棋盤箭頭的即時 MultiPV 分析](../screenshots/desktop-analysis.png)

🌐 **Read in another language:** [فارسی](../README.md) · [English](./README.en.md) · [العربية](./README.ar.md) · [বাংলা](./README.bn.md) · [Deutsch](./README.de.md) · [Español](./README.es.md) · [Français](./README.fr.md) · [हिन्दी](./README.hi.md) · [Bahasa Indonesia](./README.id.md) · [Italiano](./README.it.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Português](./README.pt.md) · [Русский](./README.ru.md) · [ไทย](./README.th.md) · [Türkçe](./README.tr.md) · [Українська](./README.uk.md) · [Tiếng Việt](./README.vi.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md)

## 為什麼你會喜歡它

- **真實引擎，真實深度。** 即時 MultiPV 分析（前 3 條線路）、評估條、彩色
  最佳走法箭頭、PV 預覽、深度/分數/時間，以及透過單一序列化引擎佇列實作的
  可取消搜尋。
- **用你的方式對弈。** 人對人或人對引擎，可選擇棋色與強度等級，具增量的真實
  西洋棋計時器，悔棋與重新開始。
- **逐步覆盤。** 全域分析會對每一步分類（最佳、優秀、良好、不準確、失誤、
  嚴重失誤、錯失勝機、精彩），顯示雙方準確率，並與 Stockfish 的最佳走法比較。
- **你的棋局屬於你。** 儲存、重新命名、重播、續弈並將棋局匯出為 PGN。分析按
  棋局快取，並在棋局或引擎設定變更時失效。
- **為小螢幕打造。** 支援 RTL 波斯語與 LTR 英語介面、木質棋盤主題、12 個本機
  產生的 SVG 棋子、分頁式工作區、觸控/拖曳輸入，以及可安裝的離線 PWA。

| 桌面端 | 行動端 |
| --- | --- |
| ![桌面端分析工作區](../screenshots/desktop-analysis.png) | ![行動端分析棋盤](../screenshots/mobile-analysis.png) |

## 快速開始

您需要 [Bun](https://bun.sh) 與一個 Stockfish 執行檔。不需要 Docker。

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

在瀏覽器中開啟 <http://127.0.0.1:8787>。伺服器預設只綁定 `127.0.0.1`
（可由 `HOST` 與 `PORT` 覆蓋）。

在 Android/Termux 上：

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

接著在 Chrome 中開啟 `http://127.0.0.1:8787`，並使用**新增至主畫面**來安裝 PWA。

實用指令：

```bash
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # live UCI checks against Stockfish
bun run build:web        # rebuild the UI bundle only
bun test                 # full test suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

### 引擎探索

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish`
→ Termux 系統路徑 → `/usr/bin/stockfish` → `/usr/local/bin/stockfish` → `PATH`。
偵測程序絕不會透過 shell 呼叫 `which`。發布的 Stockfish 執行檔已內建 NNUE
網路，因此不需要額外的 `.nnue` 檔案。

## 整體架構

```
Browser / WebView ──HTTP──▶ Bun server (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA, RTL/LTR UI          /api/* + static files             UCI, one process,
   bundled app.js           serialised analysis queue         MultiPV search
```

兩個小型接縫層讓通過測試的邏輯與其宿主環境保持獨立：

- `src/client/api.ts` 是唯一呼叫 `/api/*` 的模組；可以更換為 Tauri IPC。
- `EngineTransport` 以行為基礎，因此本機處理程序、JNI 橋接或 wasm worker 都能
  驅動 `UciEngine`。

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

| 端點 | 用途 |
| --- | --- |
| `GET /api/status` | 引擎路徑、版本與連線狀態 |
| `POST /api/analyze` / `POST /api/stop` | 即時 MultiPV 分析 / 取消 |
| `POST /api/game-analysis/start` `status` `stop` | 全域覆盤任務 |
| `GET /api/games` `POST` | 列出 / 儲存棋局 |
| `GET|PUT|PATCH|DELETE /api/games/:id` | 載入 / 更新 / 重新命名 / 刪除 |
| `GET /api/games/:id/pgn` | 匯出 PGN |
| `GET /api/games/:id/analysis` | 快取的覆盤結果 |
| `POST /api/pgn/import` | 驗證並匯入 PGN |
| `/api/play/*` | 引擎對弈模式 |
| `/api/wake-lock/*` | 選用的 Termux 喚醒鎖 |

UCI 輸入在伺服器端進行驗證（僅接受 FEN 局面、欄位有界限限制以及命令白名單）；
無效輸入會回傳 422。可嘗試 `curl -sS http://127.0.0.1:8787/api/status`。

## 平台狀態

| 目標平台 | 狀態 |
| --- | --- |
| 瀏覽器 / PWA（Bun 伺服器） | 可用；可安裝、離線外殼、透過 localhost 使用即時引擎 |
| Termux / Android WebView | 可用；喚醒鎖為選用 |
| Tauri 2 桌面端 | 後端可編譯且其命令已通過測試；桌面端完整端到端執行尚未驗證 |
| 獨立 APK | 進行中；請參閱 [docs/ANDROID.md](../docs/ANDROID.md) |

## 文件

- [架構](../docs/ARCHITECTURE.md)
- [前端遷移說明](../docs/FRONTEND-MIGRATION.md)
- [Android 建置說明](../docs/ANDROID.md)
- [分類規則](../src/classification/README.md)
- [儲存格式](../src/storage/README.md)
- [伺服器內部實作](../src/server/README.md)

## 已知限制

- 未儲存棋局的覆盤僅存在於記憶體中。
- 已儲存的棋局不會被原地覆寫；覆盤中的修改在儲存前僅保留在記憶體中。
- Windows 輔助程式尚未封裝；PWA 是支援的安裝方式。
- 桌面應用程式尚未經過端到端驗證；上方介面截圖展示的是瀏覽器/PWA 介面。

## 授權

MIT — 請參閱 [LICENSE](../LICENSE)。
