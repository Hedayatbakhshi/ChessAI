# Frontend modernization — corrected scope (as built)

Status: Preact 10 owns the player bars, move list, status line, eval bar, toolbar, board and the sidebar tab bar; the panel contents, play mode and modals are still DOM.
This document replaces the assumptions in the original modernization brief with
facts from the current tree.

## 1. Baseline (verified)

| Item | Value |
| --- | --- |
| Runtime | Bun 1.4.5 |
| Web build | `esbuild 0.28.2`, `web/app.ts` → `web/app.js`, IIFE, `--target=chrome61` |
| Tests | **266 pass, 0 fail, 48 files**, ~9 s (`bun test`) |
| Runtime dependencies | `chess.js 1.4.0` only |
| UI size | `web/app.ts` 2,878 lines; `index.html` 17.9 KB; `styles.css` 49.8 KB / 1,885 lines |
| Engine | Native Stockfish 19 process; **no `.wasm` file exists in the repo** |
| Tauri | 2; `frontendDist: ../web`; `externalBin: binaries/stockfish`; Android `minSdkVersion: 26` |
| PWA | Hand-written `web/sw.js`, network-first shell, `/api/*` never cached |

## 2. Corrections to the original brief

1. **Do not introduce Stockfish WASM or a browser Worker.**
   There is no WASM build to preserve. Web runs a native binary through Bun;
   Tauri runs a native sidecar through Rust. `AnalysisService` owns exactly one
   engine process and `PlayService` / `GameAnalysisService` share it. The
   migration must not change engine execution.

2. **"Preserve existing tests" means preserve behaviour coverage, not files.**
   14 test files assert on the *source text* of `web/app.ts` / `index.html` /
   `styles.css` (514 `expect` calls), and one boots `web/app.js` against a fake
   DOM. A component rewrite invalidates those assertions even when behaviour is
   unchanged. Convert them feature by feature, not in a bulk edit.

3. **Vitest conflicts with "no Vite".**
   Vitest is built on Vite. Recommendation: keep `bun test` (the 34 logic test
   files already pass) and add `@testing-library/preact` + `happy-dom` for
   component tests; use Playwright only for browser end-to-end tests.

4. **Tailwind 3.4 needs a Chrome 61 compatibility decision.**
   Default Tailwind colours emit `rgb(r g b / var(--tw-…))` (Chrome 65+), and
   several utilities use flex `gap` (Chrome 84), `inset` (87), `aspect-ratio`
   (88) and `:focus-visible` (86). Chrome 61 will silently drop some of these.
   Options: (a) Tailwind with a custom legacy palette/PostCSS lowering and a
   restricted utility set, (b) keep `styles.css` and use Tailwind only for new
   components, (c) raise the WebView baseline. This must be chosen before any
   panel is restyled.

5. **A real Android 8 WebView cannot be exercised here.**
   Playwright ships a current Chromium only. Chrome 61 compatibility is checked
   at build time (`esbuild --target=chrome61`, CSS audit) and must still be
   confirmed on a device. Do not claim device verification from this environment.

## 3. As-built architecture

```
Browser (RTL/PWA)                         Tauri webview (desktop / Android)
   web/app.ts                                web/app.ts
      │                                         │
      ▼                                         ▼
 src/client/api.ts  ── fetch /api/* ──▶   src/client/tauriApi.ts
      │                                   (in-process router, same services)
      ▼                                         │
 Bun server (127.0.0.1:8787)                    ├─ src/server/analysisService.ts
   ├─ AnalysisService ─┐                        ├─ src/server/gameAnalysisService.ts
   ├─ GameAnalysisService ─┤ one engine          ├─ src/server/playService.ts
   ├─ PlayService ──────┘                         ├─ TauriGameStore / TauriAnalysisStore
   ├─ GameStore / AnalysisStore (JSON)           └─ Rust commands
   └─ findEngine() → Bun.spawn(Stockfish)            ├─ engine_spawn/write/kill/running/location
                                                     └─ storage_read/write/delete/list/root
```

**Engine contract already extracted** (do not rebuild):

- `src/engine/EngineTransport.ts` — line-oriented `write/kill/waitForExit`.
- `src/engine/bunEngineTransport.ts` — `Bun.spawn`.
- `src/engine/tauriEngineTransport.ts` — Tauri events `engine://line|stderr|exit`.
- `src/engine/UciEngine.ts` — UCI semantics only; owns waiters, `id name`,
  stderr buffer. No `Bun` reference on the import path.
- `src/server/analysisService.ts` — one engine, serialized queue
  (`MAX_PENDING_JOBS = 4`), `LIVE_ANALYSIS_OPTIONS`
  (`MultiPV 3`, `movetime 1200`, `Threads 2`, `Hash 64`), exact mode restores
  those options in `finally`.
- `src/server/playService.ts` — never spawns an engine; calls
  `analysis.playSearch()`.
- `src/server/gameAnalysisService.ts` — calls `analysis.analyzeExact()`; job
  identity, cancellation, stale-result guard, separate `saved` flag.

**Frontend/backend contract already extracted:**

- `src/client/api.ts` — the only module allowed to call `/api/*`; one
  `ApiClient.request()` method, `setApiClient()` for tests/Tauri.
- `src/client/tauriBridge.ts` — the entire IPC surface as one injected object
  (`window.__TAURI__`, no npm package).
- `src/client/tauriApi.ts` — the same routes backed by the same TS services,
  Tauri storage and Tauri engine transport. This is the existing proof that the
  services are host-independent.
- `src/storage/gameStorage.ts` — `GameStorage` / `AnalysisStorage` interfaces;
  `gameStore.ts`/`analysisStore.ts` are file adapters, `tauriGameStorage.ts` is
  the Rust-command adapter.

**Pure logic that must not move into components:**

`src/chess/*`, `src/classification/*`, `src/shared/clock.ts`,
`src/shared/orientation.ts`, `src/shared/navigation.ts`,
`src/shared/focusColor.ts`, `src/shared/gameSession.ts`,
`src/shared/playStrength.ts`, `src/shared/gameName.ts`,
`src/storage/pgn.ts`, `src/storage/gameStore.ts` signature rules,
`web/boardPattern.ts`.

## 4. UI as built (the actual migration surface)

`web/app.ts` is a module-level singleton: 121 top-level functions, 137 module
bindings, 59 `addEventListener` registrations, 22 full `innerHTML` writes.
It renders by writing strings into fixed IDs from `index.html`.

State clusters:

| Cluster | Representative state |
| --- | --- |
| Session / review | `game`, `activeGameId`, `reviewReturn`, `savedBoardOrientation`, `currentSavedName` |
| Play mode | `playEnabled`, `playGame`, `playGameId`, `playMode`, `playHumanColor`, levels, polling, arrows |
| Live analysis | `analysis`, `analyzing`, `requestSeq`, `AbortController`, `previewFen/Pv/Title`, `selected`, `targets` |
| Game review | `gameAnalysisProgress`, `gameAnalysisResult`, `gameAnalysisMode`, polling, `cachedAnalysisSeq` |
| Clock | `clock`, `clockPausedByUser`, `clockWinner`, 200 ms ticker |
| Saved games | `savedGames`, `busySave`, `pendingDeleteId`, `pendingRenameId`, `busyImport` |
| Preferences | 11 `chessai.*` localStorage keys (player/target colour, skin, clock, play, wake lock, mode) |
| UI chrome | menu open, `showArrows`, `showAnalysis`, `showHistory`, modals |

Cross-cutting behaviour that must survive any rewrite:

- Board orientation is per saved game, exactly 180°, while `data-square` stays
  the real square; arrows use `squareCenter(..., playerColor)`.
- Live analysis is cancelled/superseded by `requestSeq`; preview positions
  temporarily replace the board and re-run analysis.
- Review locks move input; clocks are frozen; cached analysis mismatch is a
  status (409), never a delete.
- One engine: entering Play stops live analysis; game review uses the same
  `AnalysisService` queue; `stop` and stale-job guards are load-bearing.
- Polls update narrow regions (200 ms clock, 700 ms review progress, 300 ms
  play search) instead of `renderAll()`.

DOM contract currently relied on by tests and CSS:

`data-square`, `data-ply`, `data-pv`, `data-analysis-ply`, `data-analysis-pv`,
`data-action`, `data-id`, `data-menu-item`, `data-promo`, `data-clock`;
IDs such as `board`, `board-column`, `eval-white`, `move-list`, `analysis-body`,
`review-bar`, `review-info`, `btn-start|prev|next|current`, `saved-list`,
`game-analysis-*`, `settings-panel`, and the six modal roots.

## 5. Test inventory and migration policy

266 tests / 1,459 `expect` calls:

- **34 files / 945 expects** test pure logic, services, storage or Rust-backed
  adapters. They survive a UI rewrite unchanged.
- **14 files / 514 expects** read web sources. They mix real logic with
  implementation text:

| File | Lines | Expects | What is coupled |
| --- | --- | ---: | --- |
| `navigation-controls.test.ts` | 315 | 49 | Boots `web/app.js` against a fake DOM built from `index.html` IDs; asserts toolbar source |
| `board-orientation.test.ts` | 217 | 67 | Mostly pure; 4 source greps (`orderedSquares`, `data-square`, arrow centres) |
| `play-clock.test.ts` | 152 | 42 | Mostly pure; 4 source greps for clock wiring |
| `resume-game.test.ts` | 134 | 46 | Session rules + source greps |
| `save-naming.test.ts` | 107 | 28 | HTML/IDs + save flow source |
| `ui-correctness.test.ts` | 99 | 33 | Source slices for polling, escaping, clock; CSS strings |
| `play-board.test.ts` | 99 | 30 | Play wiring source strings |
| `board-pattern.test.ts` | 87 | 34 | Pure pattern + CSS/source |
| `saved-orientation-review.test.ts` | 87 | 33 | HTML/IDs/CSS + review source |
| `ui-play-mode.test.ts` | 76 | 45 | HTML IDs + source + service strings |
| `ui-focus.test.ts` | 73 | 36 | HTML/IDs + source + bundle string |
| `analysis-arrows.test.ts` | 74 | 9 | Arrow helper + source string |
| `board-skins.test.ts` | 68 | 28 | Assets + HTML/CSS/source |
| `menu.test.ts` | 61 | 34 | HTML/CSS + source strings |

Policy: for each migrated feature, replace the source-text assertions with
(a) a pure-logic test where one exists, and (b) a component/behaviour test that
renders the real component (Testing Library) and drives it through the same
public events. Keep the expected user-visible strings and chess outcomes; drop
only the "this function contains this line" assertions. Do not delete a file
until its behaviour is covered elsewhere.

## 6. Build and packaging (unchanged by the UI migration)

- `scripts/build-web.ts` bundles `web/app.ts` with esbuild, IIFE, Chrome 61.
  A Preact/TSX entry must be added here; no Vite.
- CSS is currently hand-written and served directly; there is no CSS build step.
- `web/sw.js` lists the offline shell manually. New bundles/assets must be added
  to its precache list (or Workbox injectManifest must generate it).
- Tauri bundles the whole `web/` directory (`frontendDist: ../web`), so the
  build output must stay there.
- Android: `scripts/build-android.sh` builds Stockfish 19 from source against
  NDK API 26 and installs it as `jniLibs/arm64-v8a/libstockfish.so`; the Rust
  `engine_location` command resolves it from `nativeLibraryDir`. Nothing in the
  UI migration may depend on a Bun server or WASM on Android.

## 7. Corrected stack decision

Adopt:

- Preact **10** (pinned; Preact 11 requires Chrome 71+; Preact 10 supports
  older WebViews).
- TypeScript + TSX, bundled by the existing esbuild pipeline.
- Preact Signals for shared app state; no global state beyond explicit stores.
- Tailwind CSS **3.4 only after** the Chrome 61 compatibility choice in §2.4
  is made. Until then, do not restyle panels.
- Lucide icons only for new chrome, imported per icon; existing SVG pieces and
  toolbar glyphs stay.
- uPlot only when the evaluation graph is actually implemented; it is not a
  prerequisite for the component migration.
- `bun test` + `@testing-library/preact` + `happy-dom`; Playwright for browser
  E2E. No Vitest unless the "no Vite" rule is explicitly dropped.
- Workbox only when the service-worker replacement is written; the current
  `sw.js` remains authoritative until then.

Do **not** introduce: WASM/Worker engine, Vite, Capacitor, a second engine
process, React, a CSS-in-JS runtime, or a new runtime dependency for chess
logic.

## 8. Phased migration (incremental, always shippable)

Each phase must leave `bun test` and `bun run build:web` green, keep web and
Tauri behaviour identical, and add behaviour coverage before removing source
assertions.

**Phase 0 — baseline and contracts (done).**
Record the baseline above; keep the engine/storage/API seams unchanged.

**Phase 1 — extract state from DOM (board slice done).**
Create stores/selectors for session, analysis, clock, play, review and saved
games. Keep `web/app.ts` as the controller and the existing DOM renderer, but
make the controller read/write the stores instead of ad-hoc module variables.
Add characterization tests for the public events (`board` click, navigation,
save/open, review, play, analysis polling) using the existing fake-DOM harness
first. Exit: no visual change; all existing tests pass; new store tests cover
cursor, orientation, clock freeze, preview, stale responses.

Landed so far (flat `web/` layout, matching the existing modules):
`web/session.ts` owns selection, legal targets and the engine preview, plus the
per-game orientation rule; `web/boardViewModel.ts` is the pure selector for the
displayed board and per-square markers. `web/app.ts` still renders the same
HTML and keeps `requestSeq`, stale-job guards and the single-engine invariant
untouched. `tests/board-view.test.ts` covers selection, legal moves,
orientation and preview. Analysis, clock, play, review and saved-game state
remain module variables in `app.ts`.

**Phase 2 — Preact shell and board (done).**
Mount a Preact root; render top bar, board column, eval bar, player bars and
  toolbar from the stores. Keep IDs/`data-*` attributes and `styles.css`.
Port one renderer at a time, starting with the most isolated one. The player
bars are done: `web/components/PlayerBar.tsx` renders the inner markup while
`app.ts` keeps the host element, its `active` class and the 200ms clock tick.
Preact 10.29.8 is pinned; esbuild uses the automatic JSX runtime with Preact,
and `tests/player-bar.test.tsx` uses Testing Library + happy-dom. The
navigation harness that boots the real bundle now provides the minimal
`createElementNS`/text-node/parent APIs Preact needs, plus serialization of
Preact's rendered children so `innerHTML` assertions still observe them.

The remaining Phase 2 renderers are done: `web/components/StatusLine.tsx`
(`web/statusView.ts`), `web/components/EvalBar.tsx` (`web/evalView.ts`),
`web/components/Toolbar.tsx` (`web/toolbarView.ts`, including the clock
freeze/pause rules) and `web/components/Board.tsx` (64 squares, pieces,
coordinates, markers and the analysis/play arrow SVG). `app.ts` keeps every
host element and its classes, the board click delegation, `data-square`, and
the review-bar buttons write from the same `toolbarView().nav` value. Source
assertions for the board and toolbar now point at those components; a
readability pass raised the 8.5–13px UI text to a 12–14px floor and the body
to 16px.

The sidebar is now one workspace instead of a six-panel stack.
`web/components/SideTabs.tsx` renders five tabs (تحلیل، حرکت‌ها، مرور،
بازی‌ها، تنظیمات) from `web/sideTabs.ts`; `app.ts` shows exactly one panel at a
time. Analysis is the default, play mode and saved-game review open history,
new/imported games return to analysis, and the menu's settings item selects the
settings pane. The toolbar's analysis/history buttons now select panes rather
than hide them, and no longer leave two "pressed" toggles pointing at hidden
content.

**Phase 3 — analysis and history panels (started).**
Port `renderAnalysis`, `renderEval`, suggestion previews, move list and review
markers. Keep analysis request sequencing in the controller/service layer.
Convert `ui-focus`, `analysis-arrows`, and relevant `ui-correctness` assertions.

The move list is done: `web/moveListView.ts` is the pure row selector and
`web/components/MoveList.tsx` renders it, while `app.ts` keeps the delegated
click listener on the host. Quality labels/classes moved to `web/quality.ts`.
Next: the analysis panel (suggestion cards, engine errors and review markers),
then the eval bar and review bar.

**Phase 4 — saved games and modals.**
Port saved list, save/rename/delete/import/export, PGN flow and the six modals.
Convert `save-naming`, `saved-orientation-review`, `resume-game` source checks.

**Phase 5 — play mode and clock.**
Port play settings, level selects, engine-search polling, auto-apply and clock
UI. Keep the single-engine rule untouched. Convert `ui-play-mode`,
`play-board`, `play-clock`.

**Phase 6 — settings, skins, target colour, responsive layout.**
Port the settings panel and board skins. Apply Tailwind only if §2.4 is
resolved; otherwise keep the existing stylesheet and use Preact structure only.
Convert `menu`, `board-skins`, `board-pattern` source checks.

**Phase 7 — PWA and cleanup.**
Move to Workbox (or update the manual precache list), remove `web/app.ts` and
its source-only tests, delete obsolete CSS, and run the browser E2E set plus a
real Android 8 WebView check.

## 9. Risks and open decisions

| Risk / decision | Why it matters | Recommendation |
| --- | --- | --- |
| Tailwind 3.4 vs Chrome 61 | Default colours, `gap`, `inset`, `aspect-ratio`, `:focus-visible` fail on 61 | Keep `styles.css` until a legacy Tailwind config is proven; do not restyle early |
| Preact 10 vs 11 | 11 needs Chrome 71+ | Pin 10.x |
| Test runner | Vitest requires Vite, which the brief forbids | Bun test + Testing Library |
| `web/app.ts` + Preact dual renderers | Two sources of truth risk divergence | Strict phase gates; one feature at a time; no long-lived dual renderer |
| Fake-DOM harness | Mocks `index.html` IDs, not real components | Keep for characterization until Testing Library covers the feature |
| Device verification | No Android 8 WebView here | Mark as unverified; require a real-device check before claiming support |
| State in DOM controls | `saveWhite.value`, selects and modal `hidden` are read as state | Phase 1 must move them to stores/controlled inputs |

## 10. Current result and next change

Phase 1, Phase 2 and the first Phase 3 slice are green: `bun test` passes 302
tests (266 original + 36 new) and `bun run build:web` still emits the Chrome 61
bundle (`web/app.js` 344.2 KB). Player bars, move list, status, eval bar,
toolbar, board and the sidebar tabs render through Preact; the panel contents,
play mode and modals remain controller-owned. Host elements, classes,
delegated clicks, `data-square` and the clock tick are unchanged.

Next: port the analysis panel to Preact, then the review bar and saved games,
and add a clock store so player-bar renders no longer depend on the 200ms DOM
tick. Keep `requestSeq`, stale-job guards, frozen review clocks and the
single-engine invariant unchanged.

That keeps the engine architecture untouched, preserves the pure-logic
assertions, and gives the later component work a stable, testable seam.
