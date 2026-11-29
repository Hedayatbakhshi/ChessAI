# Chess AI Analyzer

**Analisi e gioco degli scacchi offline, alimentati da un vero motore Stockfish locale.**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

Nessuna API cloud, nessun account, nessun CDN, nessun font remoto e nessun motore
simulato. Ogni valutazione proviene da un processo Stockfish sulla tua macchina
tramite UCI; le regole degli scacchi provengono da `chess.js`. L'interfaccia è una
PWA locale che funziona in un browser, in Termux o in un Android WebView.

![Chess AI Analyzer — analisi MultiPV dal vivo con frecce sulla scacchiera](../screenshots/desktop-analysis.png)

🌐 **Read in another language:** [فارسی](./README.fa.md) · [English](../README.md) · [العربية](./README.ar.md) · [বাংলা](./README.bn.md) · [Deutsch](./README.de.md) · [Español](./README.es.md) · [Français](./README.fr.md) · [हिन्दी](./README.hi.md) · [Bahasa Indonesia](./README.id.md) · [Italiano](./README.it.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Português](./README.pt.md) · [Русский](./README.ru.md) · [ไทย](./README.th.md) · [Türkçe](./README.tr.md) · [Українська](./README.uk.md) · [Tiếng Việt](./README.vi.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md)

## Perché ti piacerà

- **Motore reale, profondità reale.** Analisi MultiPV dal vivo (le 3 linee migliori),
  barra di valutazione, frecce colorate per la mossa migliore, anteprime PV,
  profondità/punteggio/tempo e ricerche annullabili tramite un'unica coda serializzata.
- **Gioca come vuoi.** Umano contro umano o umano contro motore, colori e livelli di
  forza selezionabili, veri orologi da scacchi con incremento, annulla e riavvia.
- **Rivedi ogni mossa.** L'analisi completa della partita classifica ogni mossa
  (migliore, eccellente, buona, imprecisione, errore, blunder, missed win, brilliant),
  mostra l'accuratezza di entrambi i lati e la confronta con la mossa migliore di Stockfish.
- **Le tue partite restano tue.** Salva, rinomina, riproduci, riprendi ed esporta le
  partite in PGN. L'analisi viene memorizzata nella cache per partita e invalidata
  quando la partita o le impostazioni del motore cambiano.
- **Pensato per schermi piccoli.** UI persiana RTL e inglese LTR, temi della scacchiera
  in legno, 12 pezzi SVG generati localmente, area di lavoro a schede, input
  touch/trascinamento e una PWA offline installabile.

| Desktop | Mobile |
| --- | --- |
| ![Area di lavoro di analisi su desktop](../screenshots/desktop-analysis.png) | ![Scacchiera di analisi su mobile](../screenshots/mobile-analysis.png) |

## Avvio rapido

Ti servono [Bun](https://bun.sh) e un binario di Stockfish. Docker non è richiesto.

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

Apri <http://127.0.0.1:8787> nel browser. Di default il server si lega solo
a `127.0.0.1` (`HOST` e `PORT` possono sovrascriverlo).

Su Android/Termux:

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

Poi apri `http://127.0.0.1:8787` in Chrome e usa **Aggiungi alla schermata Home**
per installare la PWA.

Comandi utili:

```bash
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # live UCI checks against Stockfish
bun run build:web        # rebuild the UI bundle only
bun test                 # full test suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

### Rilevamento del motore

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish`
→ Termux system path → `/usr/bin/stockfish` → `/usr/local/bin/stockfish` → `PATH`.
Il rilevamento non ricorre mai a `which` tramite shell. Il binario Stockfish rilasciato
incorpora la rete NNUE, quindi non serve un file `.nnue` separato.

## Come è strutturato

```
Browser / WebView ──HTTP──▶ Bun server (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA, RTL/LTR UI          /api/* + static files             UCI, one process,
   bundled app.js           serialised analysis queue         MultiPV search
```

Due piccole giunture mantengono la logica testata indipendente dal suo host:

- `src/client/api.ts` è l'unico modulo che chiama `/api/*`; può essere sostituito
  con IPC Tauri.
- `EngineTransport` è basato su righe, quindi un processo locale, un ponte JNI o un
  worker wasm possono tutti pilotare `UciEngine`.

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

| Endpoint | Scopo |
| --- | --- |
| `GET /api/status` | percorso del motore, versione e stato della connessione |
| `POST /api/analyze` / `POST /api/stop` | analisi MultiPV dal vivo / annullamento |
| `POST /api/game-analysis/start` `status` `stop` | processo di revisione completa della partita |
| `GET /api/games` `POST` | elenco / salvataggio delle partite |
| `GET|PUT|PATCH|DELETE /api/games/:id` | caricamento / aggiornamento / ridenominazione / eliminazione |
| `GET /api/games/:id/pgn` | esportazione PGN |
| `GET /api/games/:id/analysis` | revisione in cache |
| `POST /api/pgn/import` | validazione e importazione PGN |
| `/api/play/*` | modalità di gioco contro il motore |
| `/api/wake-lock/*` | wake lock Termux opzionale |

L'input UCI viene validato lato server (posizioni solo FEN, campi limitati e whitelist
di comandi); un input non valido restituisce 422. Prova `curl -sS http://127.0.0.1:8787/api/status`.

## Stato delle piattaforme

| Destinazione | Stato |
| --- | --- |
| Browser / PWA (server Bun) | Funzionante; installabile, shell offline, motore dal vivo via localhost |
| Termux / Android WebView | Funzionante; wake lock opzionale |
| Tauri 2 desktop | Il backend compila e i suoi comandi sono testati; un'esecuzione desktop completa end-to-end non è ancora verificata |
| Standalone APK | In corso; vedi [docs/ANDROID.md](../docs/ANDROID.md) |

## Documentazione

- [Architettura](../docs/ARCHITECTURE.md)
- [Note sulla migrazione del frontend](../docs/FRONTEND-MIGRATION.md)
- [Note sulla build Android](../docs/ANDROID.md)
- [Regole di classificazione](../src/classification/README.md)
- [Formato di archiviazione](../src/storage/README.md)
- [Internals del server](../src/server/README.md)

## Limiti noti

- La revisione di una partita non salvata esiste solo in memoria.
- Le partite salvate non vengono sovrascritte sul posto; le modifiche della revisione restano in memoria finché non vengono salvate.
- Il sidecar per Windows non è ancora impacchettato; la PWA è il percorso di installazione supportato.
- L'app desktop non è stata provata end to end; gli screenshot dell'UI qui sopra mostrano
  l'interfaccia browser/PWA.

## Licenza

MIT — vedi [LICENSE](../LICENSE).
