# Chess AI Analyzer

**Offline-Schachanalyse und -spiel, angetrieben von einer echten lokalen Stockfish-Engine.**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

Keine Cloud-API, kein Konto, kein CDN, keine externen Schriftarten und keine simulierte Engine. Jede Bewertung stammt aus einem Stockfish-Prozess auf deinem eigenen Rechner über UCI; die Schachregeln stammen aus `chess.js`. Die Oberfläche ist eine lokale PWA, die im Browser, in Termux oder in einer Android-WebView funktioniert.

![Chess AI Analyzer — live MultiPV analysis with board arrows](../screenshots/desktop-analysis.png)

🌐 **Read in another language:** [فارسی](./README.fa.md) · [English](../README.md) · [العربية](./README.ar.md) · [বাংলা](./README.bn.md) · [Deutsch](./README.de.md) · [Español](./README.es.md) · [Français](./README.fr.md) · [हिन्दी](./README.hi.md) · [Bahasa Indonesia](./README.id.md) · [Italiano](./README.it.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Português](./README.pt.md) · [Русский](./README.ru.md) · [ไทย](./README.th.md) · [Türkçe](./README.tr.md) · [Українська](./README.uk.md) · [Tiếng Việt](./README.vi.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md)

## Warum du es lieben wirst

- **Echte Engine, echte Tiefe.** Live-MultiPV-Analyse (die besten 3 Linien), Bewertungsleiste, farbige Pfeile für die besten Züge, PV-Vorschauen, Tiefe/Bewertung/Zeit und abbrechbare Suchen über eine einzige serialisierte Engine-Warteschlange.
- **Spiel, wie du willst.** Mensch gegen Mensch oder Mensch gegen Engine, wählbare Farben und Spielstärken, echte Schachuhren mit Inkrement, Rücknahme und Neustart.
- **Überprüfe jeden Zug.** Die Analyse des gesamten Spiels klassifiziert jeden Zug (bester Zug, ausgezeichnet, gut, Ungenauigkeit, Fehler, Blunder, verpasster Sieg, brillant), zeigt die Genauigkeit für beide Seiten und vergleicht sie mit Stockfishs bestem Zug.
- **Deine Partien bleiben deine.** Speichere, benenne um, spiele ab, setze fort und exportiere Partien als PGN. Die Analyse wird pro Partie zwischengespeichert und bei Änderung der Partie oder der Engine-Einstellungen ungültig gemacht.
- **Für kleine Bildschirme gemacht.** RTL-Persisch und LTR-Englisch als Oberfläche, Holzbrett-Designs, 12 lokal erzeugte SVG-Figuren, Arbeitsbereich mit Registerkarten, Touch-/Drag-Eingabe und eine installierbare Offline-PWA.

| Desktop | Mobil |
| --- | --- |
| ![Analysis workspace on desktop](../screenshots/desktop-analysis.png) | ![Analysis board on mobile](../screenshots/mobile-analysis.png) |

## Schnellstart

Du brauchst [Bun](https://bun.sh) und eine Stockfish-Binärdatei. Docker ist nicht erforderlich.

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

Öffne <http://127.0.0.1:8787> in deinem Browser. Der Server bindet standardmäßig nur an `127.0.0.1` (`HOST` und `PORT` können dies überschreiben).

Auf Android/Termux:

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

Öffne anschließend `http://127.0.0.1:8787` in Chrome und nutze **Zum Startbildschirm hinzufügen**, um die PWA zu installieren.

Nützliche Befehle:

```bash
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # live UCI checks against Stockfish
bun run build:web        # rebuild the UI bundle only
bun test                 # full test suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

### Engine-Erkennung

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish` → Termux system path → `/usr/bin/stockfish` → `/usr/local/bin/stockfish` → `PATH`.
Die Erkennung ruft niemals `which` über die Shell auf. Die veröffentlichte Stockfish-Binärdatei enthält ihr NNUE-Netzwerk, daher ist keine separate `.nnue`-Datei nötig.

## Wie es zusammenpasst

```
Browser / WebView ──HTTP──▶ Bun server (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA, RTL/LTR UI          /api/* + static files             UCI, one process,
   bundled app.js           serialised analysis queue         MultiPV search
```

Zwei kleine Schnittstellen halten die getestete Logik unabhängig von ihrer Umgebung:

- `src/client/api.ts` ist das einzige Modul, das `/api/*` aufruft; es kann durch Tauri-IPC ersetzt werden.
- `EngineTransport` ist zeilenbasiert, sodass ein lokaler Prozess, eine JNI-Brücke oder ein wasm-Worker `UciEngine` antreiben können.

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

## HTTP-API

| Endpoint | Zweck |
| --- | --- |
| `GET /api/status` | Engine-Pfad, Version und Verbindungsstatus |
| `POST /api/analyze` / `POST /api/stop` | Live-MultiPV-Analyse / Abbrechen |
| `POST /api/game-analysis/start` `status` `stop` | Aufgabe zur vollständigen Partieanalyse |
| `GET /api/games` `POST` | Partien auflisten / speichern |
| `GET|PUT|PATCH|DELETE /api/games/:id` | laden / aktualisieren / umbenennen / löschen |
| `GET /api/games/:id/pgn` | PGN exportieren |
| `GET /api/games/:id/analysis` | zwischengespeicherte Analyse |
| `POST /api/pgn/import` | PGN validieren und importieren |
| `/api/play/*` | Spielmodus gegen die Engine |
| `/api/wake-lock/*` | optionaler Termux-Wake-Lock |

UCI-Eingaben werden serverseitig validiert (nur FEN-Positionen, begrenzte Felder und eine Erlaubnisliste für Befehle); ungültige Eingaben liefern 422. Versuche `curl -sS http://127.0.0.1:8787/api/status`.

## Plattformstatus

| Ziel | Status |
| --- | --- |
| Browser / PWA (Bun server) | Funktioniert; installierbar, Offline-Hülle, Live-Engine über localhost |
| Termux / Android WebView | Funktioniert; Wake-Lock ist optional |
| Tauri 2 desktop | Backend kompiliert und seine Befehle sind getestet; ein vollständiger Desktop-Durchlauf von Anfang bis Ende ist noch nicht verifiziert |
| Standalone APK | In Arbeit; siehe [docs/ANDROID.md](../docs/ANDROID.md) |

## Dokumentation

- [Architecture](../docs/ARCHITECTURE.md)
- [Frontend migration notes](../docs/FRONTEND-MIGRATION.md)
- [Android build notes](../docs/ANDROID.md)
- [Classification rules](../src/classification/README.md)
- [Storage format](../src/storage/README.md)
- [Server internals](../src/server/README.md)

## Bekannte Einschränkungen

- Die Analyse einer ungespeicherten Partie existiert nur im Speicher.
- Gespeicherte Partien werden nicht an Ort und Stelle überschrieben; Analyseänderungen bleiben bis zum Speichern im Speicher.
- Der Windows-Sidecar ist noch nicht gepackt; PWA ist der unterstützte Installationsweg.
- Die Desktop-App wurde noch nicht von Ende zu Ende getestet; die obigen Screenshots zeigen die Browser-/PWA-Oberfläche.

## Lizenz

MIT — siehe [LICENSE](../LICENSE).
