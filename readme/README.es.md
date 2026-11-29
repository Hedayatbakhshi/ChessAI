# Chess AI Analyzer

**Análisis y juego de ajedrez sin conexión, impulsados por un motor Stockfish real y local.**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

Sin API en la nube, sin cuenta, sin CDN, sin fuentes remotas y sin motor simulado. Cada evaluación proviene de un proceso de Stockfish en tu propia máquina a través de UCI; las reglas del ajedrez provienen de `chess.js`. La interfaz es una PWA local que funciona en un navegador, en Termux o en un WebView de Android.

![Chess AI Analyzer — live MultiPV analysis with board arrows](../screenshots/desktop-analysis.png)

🌐 **Read in another language:** [فارسی](./README.fa.md) · [English](../README.md) · [العربية](./README.ar.md) · [বাংলা](./README.bn.md) · [Deutsch](./README.de.md) · [Español](./README.es.md) · [Français](./README.fr.md) · [हिन्दी](./README.hi.md) · [Bahasa Indonesia](./README.id.md) · [Italiano](./README.it.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Português](./README.pt.md) · [Русский](./README.ru.md) · [ไทย](./README.th.md) · [Türkçe](./README.tr.md) · [Українська](./README.uk.md) · [Tiếng Việt](./README.vi.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md)

## Por qué te gustará

- **Motor real, profundidad real.** Análisis MultiPV en vivo (las 3 mejores líneas), barra de evaluación, flechas de colores para las mejores jugadas, vistas previas de PV, profundidad/puntuación/tiempo y búsquedas cancelables a través de una única cola del motor serializada.
- **Juega a tu manera.** Humano contra humano o humano contra motor, colores y niveles de fuerza seleccionables, relojes de ajedrez reales con incremento, deshacer y reiniciar.
- **Revisa cada jugada.** El análisis completo de la partida clasifica cada jugada (mejor, excelente, buena, imprecisión, error, error grave, victoria perdida, brillante), muestra la precisión de ambos bandos y la compara con la mejor jugada de Stockfish.
- **Tus partidas te pertenecen.** Guarda, renombra, reproduce, reanuda y exporta partidas como PGN. El análisis se almacena en caché por partida y se invalida cuando cambian la partida o la configuración del motor.
- **Hecho para pantallas pequeñas.** Interfaz RTL en persa y LTR en inglés, temas de tablero de madera, 12 piezas SVG generadas localmente, espacio de trabajo con pestañas, entrada táctil/arrastrar y una PWA instalable sin conexión.

| Escritorio | Móvil |
| --- | --- |
| ![Analysis workspace on desktop](../screenshots/desktop-analysis.png) | ![Analysis board on mobile](../screenshots/mobile-analysis.png) |

## Inicio rápido

Necesitas [Bun](https://bun.sh) y un binario de Stockfish. Docker no es necesario.

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

Abre <http://127.0.0.1:8787> en tu navegador. El servidor solo se enlaza a `127.0.0.1` por defecto (`HOST` y `PORT` pueden modificarlo).

En Android/Termux:

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

Luego abre `http://127.0.0.1:8787` en Chrome y usa **Añadir a la pantalla de inicio** para instalar la PWA.

Comandos útiles:

```bash
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # live UCI checks against Stockfish
bun run build:web        # rebuild the UI bundle only
bun test                 # full test suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

### Detección del motor

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish` → Termux system path → `/usr/bin/stockfish` → `/usr/local/bin/stockfish` → `PATH`.
La detección nunca invoca `which` desde la shell. El binario de Stockfish publicado incorpora su red NNUE, por lo que no se necesita un archivo `.nnue` independiente.

## Cómo encaja todo

```
Browser / WebView ──HTTP──▶ Bun server (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA, RTL/LTR UI          /api/* + static files             UCI, one process,
   bundled app.js           serialised analysis queue         MultiPV search
```

Dos pequeños puntos de unión mantienen la lógica probada independiente de su entorno:

- `src/client/api.ts` es el único módulo que llama a `/api/*`; puede sustituirse por IPC de Tauri.
- `EngineTransport` está basado en líneas, por lo que un proceso local, un puente JNI o un worker wasm pueden controlar `UciEngine`.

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

## API HTTP

| Endpoint | Propósito |
| --- | --- |
| `GET /api/status` | ruta del motor, versión y estado de la conexión |
| `POST /api/analyze` / `POST /api/stop` | análisis MultiPV en vivo / cancelar |
| `POST /api/game-analysis/start` `status` `stop` | tarea de revisión completa de la partida |
| `GET /api/games` `POST` | listar / guardar partidas |
| `GET|PUT|PATCH|DELETE /api/games/:id` | cargar / actualizar / renombrar / eliminar |
| `GET /api/games/:id/pgn` | exportar PGN |
| `GET /api/games/:id/analysis` | revisión en caché |
| `POST /api/pgn/import` | validar e importar PGN |
| `/api/play/*` | modo de juego contra el motor |
| `/api/wake-lock/*` | bloqueo de suspensión de Termux opcional |

La entrada UCI se valida en el servidor (solo posiciones FEN, campos acotados y una lista blanca de comandos); una entrada no válida devuelve 422. Prueba `curl -sS http://127.0.0.1:8787/api/status`.

## Estado de la plataforma

| Objetivo | Estado |
| --- | --- |
| Browser / PWA (Bun server) | Funciona; instalable, interfaz sin conexión, motor en vivo vía localhost |
| Termux / Android WebView | Funciona; el bloqueo de suspensión es opcional |
| Tauri 2 desktop | El backend compila y sus comandos están probados; la ejecución completa de escritorio de extremo a extremo aún no está verificada |
| Standalone APK | En curso; consulta [docs/ANDROID.md](../docs/ANDROID.md) |

## Documentación

- [Architecture](../docs/ARCHITECTURE.md)
- [Frontend migration notes](../docs/FRONTEND-MIGRATION.md)
- [Android build notes](../docs/ANDROID.md)
- [Classification rules](../src/classification/README.md)
- [Storage format](../src/storage/README.md)
- [Server internals](../src/server/README.md)

## Limitaciones conocidas

- La revisión de una partida sin guardar solo existe en memoria.
- Las partidas guardadas no se sobrescriben en su lugar; las ediciones de la revisión permanecen en memoria hasta guardarse.
- El sidecar de Windows aún no está empaquetado; la PWA es la ruta de instalación admitida.
- La aplicación de escritorio no se ha probado de extremo a extremo; las capturas de pantalla anteriores muestran la interfaz del navegador/PWA.

## Licencia

MIT — consulta [LICENSE](../LICENSE).
