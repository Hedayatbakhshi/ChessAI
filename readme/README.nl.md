# Chess AI Analyzer

**Offline schaakanalyse en -spel, aangedreven door een echte lokale Stockfish-engine.**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

Geen cloud-API, geen account, geen CDN, geen externe lettertypen en geen gesimuleerde engine. Elke evaluatie komt van een Stockfish-proces op je eigen machine via UCI; de schaakregels komen van `chess.js`. De interface is een lokale PWA die werkt in een browser, in Termux of in een Android WebView.

![Chess AI Analyzer — live MultiPV-analyse met bordpijlen](../screenshots/desktop-analysis.png)

🌐 **Read in another language:** [فارسی](./README.fa.md) · [English](../README.md) · [العربية](./README.ar.md) · [বাংলা](./README.bn.md) · [Deutsch](./README.de.md) · [Español](./README.es.md) · [Français](./README.fr.md) · [हिन्दी](./README.hi.md) · [Bahasa Indonesia](./README.id.md) · [Italiano](./README.it.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Português](./README.pt.md) · [Русский](./README.ru.md) · [ไทย](./README.th.md) · [Türkçe](./README.tr.md) · [Українська](./README.uk.md) · [Tiếng Việt](./README.vi.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md)

## Waarom je het zult waarderen

- **Echte engine, echte diepgang.** Live MultiPV-analyse (top 3 varianten), evaluatiebalk, gekleurde pijlen voor de beste zet, PV-voorvertoningen, diepte/score/tijd en annuleerbare zoekopdrachten via één geserialiseerde engine-wachtrij.
- **Speel op jouw manier.** Mens tegen mens of mens tegen engine, kiesbare kleuren en sterkteniveaus, echte schaakklokken met increment, ongedaan maken en herstarten.
- **Bekijk elke zet.** Volledige partijanalyse classificeert elke zet (best, uitstekend, goed, onnauwkeurigheid, fout, blunder, gemiste winst, briljant), toont de nauwkeurigheid voor beide kanten en vergelijkt met de beste zet van Stockfish.
- **Jouw partijen blijven van jou.** Opslaan, hernoemen, herhalen, hervatten en exporteren als PGN. Analyse wordt per partij gecachet en ongeldig gemaakt wanneer de partij- of engine-instellingen veranderen.
- **Gemaakt voor kleine schermen.** RTL-Perzische en LTR-Engelse interface, houten bordthema's, 12 lokaal gegenereerde SVG-stukken, werkblad met tabbladen, aanraak-/sleepinvoer en een installeerbare offline PWA.

| Desktop | Mobiel |
| --- | --- |
| ![Analysewerkblad op desktop](../screenshots/desktop-analysis.png) | ![Analysebord op mobiel](../screenshots/mobile-analysis.png) |

## Snel aan de slag

Je hebt [Bun](https://bun.sh) en een Stockfish-binary nodig. Docker is niet vereist.

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

Open <http://127.0.0.1:8787> in je browser. De server luistert standaard alleen op `127.0.0.1` (`HOST` en `PORT` kunnen dit overschrijven).

Op Android/Termux:

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

Open daarna `http://127.0.0.1:8787` in Chrome en gebruik **Toevoegen aan startscherm** om de PWA te installeren.

Nuttige commando's:

```bash
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # live UCI checks against Stockfish
bun run build:web        # rebuild the UI bundle only
bun test                 # full test suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

### Engine-detectie

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish` → Termux-systeempad → `/usr/bin/stockfish` → `/usr/local/bin/stockfish` → `PATH`. Detectie roept nooit `which` aan via de shell. De uitgebrachte Stockfish-binary bevat zijn NNUE-netwerk ingebed, dus er is geen apart `.nnue`-bestand nodig.

## Hoe het in elkaar zit

```
Browser / WebView ──HTTP──▶ Bun server (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA, RTL/LTR UI          /api/* + static files             UCI, one process,
   bundled app.js           serialised analysis queue         MultiPV search
```

Twee kleine naden houden de geteste logica onafhankelijk van de host:

- `src/client/api.ts` is het enige module dat `/api/*` aanroept; het kan worden vervangen door Tauri IPC.
- `EngineTransport` is regelgebaseerd, zodat een lokaal proces, een JNI-brug of een wasm-worker allemaal `UciEngine` kunnen aansturen.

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

| Endpoint | Doel |
| --- | --- |
| `GET /api/status` | enginepad, versie en verbindingsstatus |
| `POST /api/analyze` / `POST /api/stop` | live MultiPV-analyse / annuleren |
| `POST /api/game-analysis/start` `status` `stop` | taak voor volledige partijanalyse |
| `GET /api/games` `POST` | partijen weergeven / opslaan |
| `GET|PUT|PATCH|DELETE /api/games/:id` | laden / bijwerken / hernoemen / verwijderen |
| `GET /api/games/:id/pgn` | PGN exporteren |
| `GET /api/games/:id/analysis` | gecachete analyse |
| `POST /api/pgn/import` | PGN valideren en importeren |
| `/api/play/*` | speelmodus tegen de engine |
| `/api/wake-lock/*` | optionele Termux-wakelock |

UCI-invoer wordt serverzijdig gevalideerd (alleen FEN-posities, begrensde velden en een whitelist van commando's); ongeldige invoer geeft 422 terug. Probeer `curl -sS http://127.0.0.1:8787/api/status`.

## Platformstatus

| Doelplatform | Status |
| --- | --- |
| Browser / PWA (Bun server) | Werkt; installeerbaar, offline schil, live engine via localhost |
| Termux / Android WebView | Werkt; wakelock is optioneel |
| Tauri 2 desktop | De backend compileert en de commando's zijn getest; een volledige end-to-end desktoprun is nog niet geverifieerd |
| Standalone APK | In ontwikkeling; zie [docs/ANDROID.md](../docs/ANDROID.md) |

## Documentatie

- [Architectuur](../docs/ARCHITECTURE.md)
- [Migratienotities frontend](../docs/FRONTEND-MIGRATION.md)
- [Bouwnotities Android](../docs/ANDROID.md)
- [Classificatieregels](../src/classification/README.md)
- [Opslagformaat](../src/storage/README.md)
- [Interne werking van de server](../src/server/README.md)

## Bekende beperkingen

- Analyse van een niet-opgeslagen partij bestaat alleen in het geheugen.
- Opgeslagen partijen worden niet ter plaatse overschreven; wijzigingen in de analyse blijven in het geheugen tot ze worden opgeslagen.
- De Windows-sidecar is nog niet verpakt; de PWA is de ondersteunde installatieroute.
- De desktopapp is nog niet end-to-end getest; de bovenstaande screenshots tonen de browser-/PWA-interface.

## Licentie

MIT — zie [LICENSE](../LICENSE).
