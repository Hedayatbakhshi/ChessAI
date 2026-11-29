# Chess AI Analyzer

**Offline chess analysis and play, powered by a real local Stockfish engine.**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

No cloud API, no account, no CDN, no remote fonts and no simulated engine. Every
evaluation comes from a Stockfish process on your own machine over UCI; chess
rules come from `chess.js`. The interface is a local PWA that works in a
browser, in Termux, or in an Android WebView.

![Chess AI Analyzer — live MultiPV analysis with board arrows](./screenshots/desktop-analysis.png)

🌐 **Read in another language:** [فارسی](./readme/README.fa.md) · [English](./README.md) · [العربية](./readme/README.ar.md) · [বাংলা](./readme/README.bn.md) · [Deutsch](./readme/README.de.md) · [Español](./readme/README.es.md) · [Français](./readme/README.fr.md) · [हिन्दी](./readme/README.hi.md) · [Bahasa Indonesia](./readme/README.id.md) · [Italiano](./readme/README.it.md) · [日本語](./readme/README.ja.md) · [한국어](./readme/README.ko.md) · [Nederlands](./readme/README.nl.md) · [Polski](./readme/README.pl.md) · [Português](./readme/README.pt.md) · [Русский](./readme/README.ru.md) · [ไทย](./readme/README.th.md) · [Türkçe](./readme/README.tr.md) · [Українська](./readme/README.uk.md) · [Tiếng Việt](./readme/README.vi.md) · [简体中文](./readme/README.zh-CN.md) · [繁體中文](./readme/README.zh-TW.md)

## Why you'll like it

- **Real engine, real depth.** Live MultiPV analysis (top 3 lines), evaluation
  bar, coloured best-move arrows, PV previews, depth/score/time, and cancellable
  searches through one serialised engine queue.
- **Play your way.** Human vs human or human vs engine, selectable colours and
  strength levels, real chess clocks with increment, undo and restart.
- **Review every move.** Full-game analysis classifies each move (best,
  excellent, good, inaccuracy, mistake, blunder, missed win, brilliant), shows
  accuracy for both sides, and compares against Stockfish's best move.
- **Your games stay yours.** Save, rename, replay, resume and export games as
  PGN. Analysis is cached per game and invalidated when the game or engine
  settings change.
- **Made for small screens.** RTL Persian and LTR English UI, wood board
  themes, 12 locally generated SVG pieces, tabbed workspace, touch/drag input,
  and an installable offline PWA.

| Desktop | Mobile |
| --- | --- |
| ![Analysis workspace on desktop](./screenshots/desktop-analysis.png) | ![Analysis board on mobile](./screenshots/mobile-analysis.png) |

## Quick start

You need [Bun](https://bun.sh) and a Stockfish binary. Docker is not required.

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

Open <http://127.0.0.1:8787> in your browser. The server only binds to
`127.0.0.1` by default (`HOST` and `PORT` can override it).

On Android/Termux:

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

Then open `http://127.0.0.1:8787` in Chrome and use **Add to Home screen** to
install the PWA.

Useful commands:

```bash
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # live UCI checks against Stockfish
bun run build:web        # rebuild the UI bundle only
bun test                 # full test suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

### Engine discovery

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish`
→ Termux system path → `/usr/bin/stockfish` → `/usr/local/bin/stockfish` → `PATH`.
Detection never shells out to `which`. The released Stockfish binary embeds its
NNUE network, so no separate `.nnue` file is needed.

## How it fits together

```
Browser / WebView ──HTTP──▶ Bun server (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA, RTL/LTR UI          /api/* + static files             UCI, one process,
   bundled app.js           serialised analysis queue         MultiPV search
```

Two small seams keep the tested logic independent of its host:

- `src/client/api.ts` is the only module that calls `/api/*`; it can be swapped
  for Tauri IPC.
- `EngineTransport` is line-based, so a local process, a JNI bridge or a wasm
  worker can all drive `UciEngine`.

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

| Endpoint | Purpose |
| --- | --- |
| `GET /api/status` | engine path, version and connection state |
| `POST /api/analyze` / `POST /api/stop` | live MultiPV analysis / cancel |
| `POST /api/game-analysis/start` `status` `stop` | full-game review job |
| `GET /api/games` `POST` | list / save games |
| `GET|PUT|PATCH|DELETE /api/games/:id` | load / update / rename / delete |
| `GET /api/games/:id/pgn` | export PGN |
| `GET /api/games/:id/analysis` | cached review |
| `POST /api/pgn/import` | validate and import PGN |
| `/api/play/*` | engine play mode |
| `/api/wake-lock/*` | optional Termux wake lock |

UCI input is validated server-side (FEN-only positions, bounded fields and a
command whitelist); invalid input returns 422. Try `curl -sS http://127.0.0.1:8787/api/status`.

## Platform status

| Target | State |
| --- | --- |
| Browser / PWA (Bun server) | Working; installable, offline shell, live engine via localhost |
| Termux / Android WebView | Working; wake lock is optional |
| Tauri 2 desktop | Back end compiles and its commands are tested; full end-to-end desktop run is not yet verified |
| Standalone APK | In progress; see [docs/ANDROID.md](./docs/ANDROID.md) |

## Documentation

- [Architecture](./docs/ARCHITECTURE.md)
- [Frontend migration notes](./docs/FRONTEND-MIGRATION.md)
- [Android build notes](./docs/ANDROID.md)
- [Classification rules](./src/classification/README.md)
- [Storage format](./src/storage/README.md)
- [Server internals](./src/server/README.md)

## Known limits

- Game review of an unsaved game lives in memory only.
- Saved games are not overwritten in place; review edits stay in memory until saved.
- The Windows sidecar is not packaged yet; PWA is the supported install path.
- The desktop app has not been exercised end to end; the UI screenshots above
  show the browser/PWA interface.

## License

MIT — see [LICENSE](./LICENSE).
