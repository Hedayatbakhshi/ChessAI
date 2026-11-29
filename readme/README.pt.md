# Chess AI Analyzer

**Análise e jogo de xadrez offline, com um motor Stockfish local real.**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

Sem API na nuvem, sem conta, sem CDN, sem fontes remotas e sem motor simulado. Cada avaliação vem de um processo Stockfish na sua própria máquina via UCI; as regras do xadrez vêm de `chess.js`. A interface é uma PWA local que funciona num navegador, no Termux ou num WebView do Android.

![Chess AI Analyzer — análise MultiPV ao vivo com setas no tabuleiro](../screenshots/desktop-analysis.png)

🌐 **Read in another language:** [فارسی](./README.fa.md) · [English](../README.md) · [العربية](./README.ar.md) · [বাংলা](./README.bn.md) · [Deutsch](./README.de.md) · [Español](./README.es.md) · [Français](./README.fr.md) · [हिन्दी](./README.hi.md) · [Bahasa Indonesia](./README.id.md) · [Italiano](./README.it.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Português](./README.pt.md) · [Русский](./README.ru.md) · [ไทย](./README.th.md) · [Türkçe](./README.tr.md) · [Українська](./README.uk.md) · [Tiếng Việt](./README.vi.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md)

## Por que você vai gostar

- **Motor real, profundidade real.** Análise MultiPV ao vivo (3 melhores linhas), barra de avaliação, setas coloridas para as melhores jogadas, prévias de PV, profundidade/pontuação/tempo e buscas canceláveis por meio de uma única fila serializada do motor.
- **Jogue do seu jeito.** Humano contra humano ou humano contra motor, cores e níveis de força selecionáveis, relógios de xadrez reais com incremento, desfazer e reiniciar.
- **Revise cada jogada.** A análise da partida completa classifica cada jogada (melhor, excelente, boa, imprecisão, erro, blunder, vitória perdida, brilhante), mostra a precisão de ambos os lados e compara com a melhor jogada do Stockfish.
- **Suas partidas são suas.** Salvar, renomear, repetir, retomar e exportar partidas como PGN. A análise é armazenada em cache por partida e invalidada quando a partida ou as configurações do motor mudam.
- **Feito para telas pequenas.** Interface RTL em persa e LTR em inglês, temas de tabuleiro de madeira, 12 peças SVG geradas localmente, espaço de trabalho com abas, entrada por toque/arrastar e uma PWA offline instalável.

| Desktop | Celular |
| --- | --- |
| ![Espaço de análise no desktop](../screenshots/desktop-analysis.png) | ![Tabuleiro de análise no celular](../screenshots/mobile-analysis.png) |

## Início rápido

Você precisa do [Bun](https://bun.sh) e de um binário do Stockfish. Docker não é necessário.

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

Abra <http://127.0.0.1:8787> no navegador. Por padrão, o servidor só escuta em `127.0.0.1` (`HOST` e `PORT` podem substituir isso).

No Android/Termux:

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

Em seguida, abra `http://127.0.0.1:8787` no Chrome e use **Adicionar à tela inicial** para instalar a PWA.

Comandos úteis:

```bash
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # live UCI checks against Stockfish
bun run build:web        # rebuild the UI bundle only
bun test                 # full test suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

### Detecção do motor

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish` → caminho do sistema no Termux → `/usr/bin/stockfish` → `/usr/local/bin/stockfish` → `PATH`. A detecção nunca chama `which` pelo shell. O binário lançado do Stockfish incorpora sua rede NNUE, portanto nenhum arquivo `.nnue` separado é necessário.

## Como tudo se encaixa

```
Browser / WebView ──HTTP──▶ Bun server (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA, RTL/LTR UI          /api/* + static files             UCI, one process,
   bundled app.js           serialised analysis queue         MultiPV search
```

Duas pequenas costuras mantêm a lógica testada independente do seu host:

- `src/client/api.ts` é o único módulo que chama `/api/*`; ele pode ser trocado por IPC do Tauri.
- `EngineTransport` é baseado em linhas, então um processo local, uma ponte JNI ou um worker wasm podem todos controlar `UciEngine`.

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

| Endpoint | Finalidade |
| --- | --- |
| `GET /api/status` | caminho do motor, versão e estado da conexão |
| `POST /api/analyze` / `POST /api/stop` | análise MultiPV ao vivo / cancelar |
| `POST /api/game-analysis/start` `status` `stop` | tarefa de análise da partida completa |
| `GET /api/games` `POST` | listar / salvar partidas |
| `GET|PUT|PATCH|DELETE /api/games/:id` | carregar / atualizar / renomear / excluir |
| `GET /api/games/:id/pgn` | exportar PGN |
| `GET /api/games/:id/analysis` | análise em cache |
| `POST /api/pgn/import` | validar e importar PGN |
| `/api/play/*` | modo de jogo contra o motor |
| `/api/wake-lock/*` | wake lock opcional do Termux |

A entrada UCI é validada no servidor (posições apenas em FEN, campos limitados e uma lista de permissões de comandos); entradas inválidas retornam 422. Experimente `curl -sS http://127.0.0.1:8787/api/status`.

## Status das plataformas

| Plataforma | Estado |
| --- | --- |
| Browser / PWA (Bun server) | Funcionando; instalável, casca offline, motor ao vivo via localhost |
| Termux / Android WebView | Funcionando; wake lock é opcional |
| Tauri 2 desktop | O back end compila e seus comandos são testados; uma execução desktop completa de ponta a ponta ainda não foi verificada |
| Standalone APK | Em andamento; veja [docs/ANDROID.md](../docs/ANDROID.md) |

## Documentação

- [Arquitetura](../docs/ARCHITECTURE.md)
- [Notas de migração do frontend](../docs/FRONTEND-MIGRATION.md)
- [Notas de compilação para Android](../docs/ANDROID.md)
- [Regras de classificação](../src/classification/README.md)
- [Formato de armazenamento](../src/storage/README.md)
- [Funcionamento interno do servidor](../src/server/README.md)

## Limitações conhecidas

- A análise de uma partida não salva existe apenas em memória.
- Partidas salvas não são sobrescritas no local; edições da análise permanecem em memória até serem salvas.
- O sidecar do Windows ainda não está empacotado; a PWA é o caminho de instalação suportado.
- O aplicativo desktop ainda não foi testado de ponta a ponta; as capturas de tela acima mostram a interface do navegador/PWA.

## Licença

MIT — veja [LICENSE](../LICENSE).
