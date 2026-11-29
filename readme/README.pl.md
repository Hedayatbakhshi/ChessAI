# Chess AI Analyzer

**Offline analiza i gra w szachy, zasilana prawdziwym lokalnym silnikiem Stockfish.**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

Żadnego cloud API, konta, CDN, zdalnych fontów ani symulowanego silnika. Każda ocena pochodzi z procesu Stockfish na Twoim komputerze przez UCI; zasady szachów pochodzą z `chess.js`. Interfejs to lokalna PWA, która działa w przeglądarce, w Termux lub w Android WebView.

![Chess AI Analyzer — analiza MultiPV na żywo ze strzałkami na szachownicy](../screenshots/desktop-analysis.png)

🌐 **Read in another language:** [فارسی](./README.fa.md) · [English](../README.md) · [العربية](./README.ar.md) · [বাংলা](./README.bn.md) · [Deutsch](./README.de.md) · [Español](./README.es.md) · [Français](./README.fr.md) · [हिन्दी](./README.hi.md) · [Bahasa Indonesia](./README.id.md) · [Italiano](./README.it.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Português](./README.pt.md) · [Русский](./README.ru.md) · [ไทย](./README.th.md) · [Türkçe](./README.tr.md) · [Українська](./README.uk.md) · [Tiếng Việt](./README.vi.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md)

## Dlaczego Ci się spodoba

- **Prawdziwy silnik, prawdziwa głębia.** Analiza MultiPV na żywo (3 najlepsze linie), pasek oceny, kolorowe strzałki najlepszych ruchów, podglądy PV, głębia/ocena/czas oraz możliwość anulowania wyszukiwań przez jedną zserializowaną kolejkę silnika.
- **Graj na swój sposób.** Człowiek przeciw człowiekowi lub człowiek przeciw silnikowi, wybieralne kolory i poziomy siły, prawdziwe zegary szachowe z inkrementem, cofanie i restart.
- **Przeanalizuj każdy ruch.** Analiza całej partii klasyfikuje każdy ruch (najlepszy, doskonały, dobry, niedokładność, błąd, gruby błąd, zmarnowana wygrana, błyskotliwy), pokazuje dokładność obu stron i porównuje z najlepszym ruchem Stockfisha.
- **Twoje partie zostają Twoje.** Zapisuj, zmieniaj nazwę, odtwarzaj, wznawiaj i eksportuj partie do PGN. Analiza jest buforowana dla każdej partii i unieważniana przy zmianie partii lub ustawień silnika.
- **Stworzone dla małych ekranów.** Interfejs RTL po persku i LTR po angielsku, drewniane motywy szachownicy, 12 lokalnie generowanych figur SVG, obszar roboczy z zakładkami, obsługa dotyku i przeciągania oraz instalowalna, offline'owa PWA.

| Desktop | Mobilne |
| --- | --- |
| ![Obszar analizy na desktopie](../screenshots/desktop-analysis.png) | ![Szachownica analizy na telefonie](../screenshots/mobile-analysis.png) |

## Szybki start

Potrzebujesz [Bun](https://bun.sh) i pliku wykonywalnego Stockfish. Docker nie jest wymagany.

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

Otwórz <http://127.0.0.1:8787> w przeglądarce. Serwer domyślnie nasłuchuje tylko na `127.0.0.1` (`HOST` i `PORT` mogą to nadpisać).

Na Androidzie/Termux:

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

Następnie otwórz `http://127.0.0.1:8787` w Chrome i użyj **Dodaj do ekranu głównego**, aby zainstalować PWA.

Przydatne polecenia:

```bash
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # live UCI checks against Stockfish
bun run build:web        # rebuild the UI bundle only
bun test                 # full test suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

### Wykrywanie silnika

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish` → systemowa ścieżka Termux → `/usr/bin/stockfish` → `/usr/local/bin/stockfish` → `PATH`. Wykrywanie nigdy nie wywołuje `which` przez powłokę. Wydana wersja binarna Stockfisha zawiera wbudowaną sieć NNUE, więc nie jest potrzebny osobny plik `.nnue`.

## Jak to jest zbudowane

```
Browser / WebView ──HTTP──▶ Bun server (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA, RTL/LTR UI          /api/* + static files             UCI, one process,
   bundled app.js           serialised analysis queue         MultiPV search
```

Dwa małe szwy utrzymują przetestowaną logikę niezależną od środowiska hosta:

- `src/client/api.ts` to jedyny moduł wywołujący `/api/*`; można go zastąpić przez IPC Tauri.
- `EngineTransport` jest oparty na liniach, więc lokalny proces, mostek JNI lub worker wasm mogą sterować `UciEngine`.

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

| Endpoint | Cel |
| --- | --- |
| `GET /api/status` | ścieżka silnika, wersja i stan połączenia |
| `POST /api/analyze` / `POST /api/stop` | analiza MultiPV na żywo / anulowanie |
| `POST /api/game-analysis/start` `status` `stop` | zadanie analizy całej partii |
| `GET /api/games` `POST` | lista / zapis partii |
| `GET|PUT|PATCH|DELETE /api/games/:id` | wczytanie / aktualizacja / zmiana nazwy / usunięcie |
| `GET /api/games/:id/pgn` | eksport PGN |
| `GET /api/games/:id/analysis` | buforowana analiza |
| `POST /api/pgn/import` | walidacja i import PGN |
| `/api/play/*` | tryb gry z silnikiem |
| `/api/wake-lock/*` | opcjonalna blokada uśpienia Termux |

Dane wejściowe UCI są walidowane po stronie serwera (tylko pozycje FEN, ograniczone pola i biała lista poleceń); nieprawidłowe dane zwracają 422. Spróbuj `curl -sS http://127.0.0.1:8787/api/status`.

## Status platform

| Platforma | Stan |
| --- | --- |
| Browser / PWA (Bun server) | Działa; instalowalna, offline'owa powłoka, silnik na żywo przez localhost |
| Termux / Android WebView | Działa; blokada uśpienia jest opcjonalna |
| Tauri 2 desktop | Backend się kompiluje, a jego polecenia są przetestowane; pełny przebieg desktopowy end-to-end nie został jeszcze zweryfikowany |
| Standalone APK | W toku; zob. [docs/ANDROID.md](../docs/ANDROID.md) |

## Dokumentacja

- [Architektura](../docs/ARCHITECTURE.md)
- [Notatki o migracji frontendu](../docs/FRONTEND-MIGRATION.md)
- [Notatki o budowie Androida](../docs/ANDROID.md)
- [Zasady klasyfikacji](../src/classification/README.md)
- [Format przechowywania danych](../src/storage/README.md)
- [Wnętrze serwera](../src/server/README.md)

## Znane ograniczenia

- Analiza niezapisanej partii istnieje tylko w pamięci.
- Zapisane partie nie są nadpisywane w miejscu; zmiany analizy pozostają w pamięci do momentu zapisania.
- Sidecar dla Windows nie jest jeszcze spakowany; PWA jest obsługiwaną ścieżką instalacji.
- Aplikacja desktopowa nie została jeszcze przetestowana end-to-end; powyższe zrzuty ekranu pokazują interfejs przeglądarki/PWA.

## Licencja

MIT — zob. [LICENSE](../LICENSE).
