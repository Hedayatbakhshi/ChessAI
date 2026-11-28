# Chess AI Analyzer

Offline chess analysis and play against a real Stockfish engine, with a Persian
(RTL) web interface that installs as a PWA.

No cloud API, no external server, no CDN, no remote fonts, and no simulated
engine: every evaluation comes from a Stockfish process running on your own
machine, spoken to over UCI. Chess rules are handled by `chess.js` 1.4.0.

**Status:** the web app is complete and tested (255 tests). A Tauri 2 desktop
back end is scaffolded and compiles; the desktop app does not yet run end to end
(see [Desktop](#desktop-status)). The standalone Android app wiring and API 26+
build path are in progress; Android support is not claimed until an APK is
checked on a real device.

Persian documentation: [README.md](./README.md).

---

## Features

- **Live analysis** — MultiPV 3, evaluation bar, best-move arrows, depth and
  score, cancellable searches with a bounded queue.
- **Play against the engine** — several strength levels, configurable engine
  threads/hash, undo, restart, either colour, real chess clocks with increment.
- **Full game review** — move-by-move classification (brilliant, best,
  excellent, good, inaccuracy, mistake, blunder), accuracy percentages, best-move
  comparison, progress reporting.
- **Game library** — save, rename, delete, replay, resume, PGN import/export,
  cached analysis per game.
- **Board and pieces** — twelve local SVG pieces, wood board themes, board
  orientation per saved game, focus-on-colour highlighting.
- **PWA** — installable, offline shell, service worker that never caches
  `/api/*`.

## Requirements

| Component | Version used here | Notes |
| --- | --- | --- |
| Bun | 1.4.5 | runtime, bundler and test runner |
| Stockfish | 19 (`sf_19`) | native binary; the released binary embeds its NNUE net |
| Browser | current Chrome / Firefox | UI only |

Docker is **not** required, and the engine does not run inside the browser.

## Quick start

### On a PC (Linux / Windows)

```bash
# 1. tools: put Bun on PATH (or ./.tools/bun) and Stockfish anywhere executable
# 2. install the single dependency
bun install

# 3. verify the toolchain
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # real UCI: uciok, MultiPV=3, three PVs

# 4. run
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

Open <http://127.0.0.1:8787>. `HOST` and `PORT` override the bind address; the
server binds to `127.0.0.1` by default.

### On Android via Termux

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

Then open `http://127.0.0.1:8787` in Chrome.

### Other commands

```bash
bun run build:web        # rebuild only the UI bundle
bun test                 # full suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

## Engine discovery

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish`
→ `/data/data/com.termux/files/usr/bin/stockfish` → `/usr/bin/stockfish` →
`/usr/local/bin/stockfish` → `PATH`.

Detection never uses `which`. The vendored path is relative to `$HOME`, so a
clone elsewhere needs `CHESSAI_ENGINE_PATH`.

## Architecture

```
Browser / WebView ──HTTP──▶ Bun server 127.0.0.1:8787 ──stdin/stdout──▶ Stockfish
   RTL UI, PWA              /api/* + static files            UCI, one process,
   bundled app.js           serialized job queue             MultiPV search
```

Two seams keep the tested logic independent of its host:

```
web/app.ts ──▶ src/client/api.ts ──▶ fetch /api/*     (Bun, today)
                                  └─▶ Tauri IPC       (desktop, planned)

AnalysisService ──▶ UciEngine ──▶ EngineTransport ──▶ Bun.spawn      (today)
                                                  ├─▶ Tauri sidecar  (desktop)
                                                  └─▶ JNI / wasm     (Android)
```

- `src/client/api.ts` is the only module allowed to call `/api/*`.
- `EngineTransport` (`src/engine/EngineTransport.ts`) is line-based, so a
  process, a JNI bridge or a wasm worker can all implement it.

### Layout

```
src/
  chess/            rules wrapper (chess.js), FEN/SAN/PGN, snapshots
  engine/           UciEngine, uciParser, EngineTransport, engine discovery
  classification/   centipawn loss, move quality, accuracy, FEN cache
  server/           HTTP routes, AnalysisService, game analysis, play service
  storage/          atomic JSON stores + storage interfaces + Tauri adapters
  shared/           pure types and logic (clock, orientation, strength, input validation)
  client/           API facade, Tauri bridge, Tauri API client
web/                index.html, styles.css, app.ts → app.js (built), service worker
scripts/            build, env check, engine verification, asset generation
src-tauri/          Rust back end: engine process + file storage commands
tests/              255 tests across 46 files
data/               runtime data: saved games and analyses (user data, gitignored)
```

## API

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/status` | GET | engine connected, path, version |
| `/api/analyze` | POST | live MultiPV analysis of one position |
| `/api/stop` | POST | cancel the running search |
| `/api/game-analysis/start` | POST | start a full-game review job |
| `/api/game-analysis/status` | GET | job progress |
| `/api/game-analysis/stop` | POST | cancel the review |
| `/api/games` | GET / POST | list / save games |
| `/api/games/:id` | GET / PUT / PATCH / DELETE | load / update / rename / delete |
| `/api/games/:id/pgn` | GET | export PGN |
| `/api/games/:id/analysis` | GET | cached review for a game |
| `/api/pgn/import` | POST | validate and import PGN |
| `/api/play/start` `status` `stop` `exit` | POST / GET | engine play mode |
| `/api/wake-lock/*` | GET / POST | optional Termux wake lock |

UCI input is validated server-side: `position fen …` only, bounded FEN length,
bounded move list, and a command whitelist. Non-conforming input returns 422.

## Testing

```bash
bun test                 # 255 pass, 46 files
bun run verify-engine    # 8 real-engine checks against Stockfish
```

Tests cover chess legality, clocks, classification, storage atomicity, the API
handlers, the engine queue, and both transport seams (a fake Tauri bridge drives
the IPC transport and the Rust-backed stores). `bunfig.toml` preloads the Bun
engine locator, since `AnalysisService` no longer touches the filesystem itself.

## Desktop status

`src-tauri/` contains a Tauri 2 back end:

- `commands/engine.rs` — spawn/write/kill the Stockfish sidecar and stream its
  output as `engine://line`, `engine://stderr`, `engine://exit` events.
- `commands/storage.rs` — read/write/list/delete JSON documents in the platform
  app-data directory, with id validation and atomic writes.
- `cargo check` and `cargo test` pass.

The Tauri webview now installs an in-process API router and uses app-private
storage. The desktop build compiles, but it has not been checked end to end in
this work session.

## Known limitations

- No `.nnue` file is shipped separately; the released Stockfish binary embeds it.
- Game review of an unsaved game lives only in memory.
- Saved games cannot be overwritten in place; a review edit stays in memory until
  saved.
- The Windows (`stockfish.exe`) sidecar is not packaged yet; Android uses the
  separate `jniLibs` build path in [docs/ANDROID.md](./docs/ANDROID.md).
- The UI has not been visually verified against a reference screenshot.

## License

MIT — see [LICENSE](./LICENSE).
