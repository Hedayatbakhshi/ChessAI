# Chess AI Analyzer

**실제 로컬 Stockfish 엔진으로 구동되는 오프라인 체스 분석 및 대국.**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

클라우드 API, 계정, CDN, 원격 글꼴, 시뮬레이션 엔진이 없습니다. 모든 평가는 UCI를 통해
내 컴퓨터의 Stockfish 프로세스에서 나오며, 체스 규칙은 `chess.js`에서 가져옵니다.
인터페이스는 브라우저, Termux, Android WebView에서 동작하는
로컬 PWA입니다.

![Chess AI Analyzer — 보드 화살표가 있는 실시간 MultiPV 분석](../screenshots/desktop-analysis.png)

🌐 **Read in another language:** [فارسی](../README.md) · [English](./README.en.md) · [العربية](./README.ar.md) · [বাংলা](./README.bn.md) · [Deutsch](./README.de.md) · [Español](./README.es.md) · [Français](./README.fr.md) · [हिन्दी](./README.hi.md) · [Bahasa Indonesia](./README.id.md) · [Italiano](./README.it.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Português](./README.pt.md) · [Русский](./README.ru.md) · [ไทย](./README.th.md) · [Türkçe](./README.tr.md) · [Українська](./README.uk.md) · [Tiếng Việt](./README.vi.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md)

## 이런 점이 마음에 들 이유

- **진짜 엔진, 진짜 깊이.** 실시간 MultiPV 분석(상위 3개 라인), 평가 막대, 색깔 있는
  최선의 수 화살표, PV 미리보기, 깊이/점수/시간, 그리고 하나로 직렬화된 엔진 큐를
  통해 취소 가능한 탐색.
- **원하는 방식으로 두세요.** 사람 대 사람 또는 사람 대 엔진, 색상과 강도 수준 선택,
  증분(increment)이 있는 실제 체스 시계, 실행 취소와 다시 시작.
- **모든 수를 검토하세요.** 전체 대국 분석은 각 수를 분류하고(최선, 훌륭함, 좋음,
  부정확, 실수, 대실수, 놓친 승리, 훌륭한 수), 양쪽의 정확도를 표시하며, Stockfish의
  최선의 수와 비교합니다.
- **대국은 여러분의 것입니다.** 저장, 이름 변경, 다시보기, 이어서 하기, PGN으로
  내보내기. 분석은 대국별로 캐시되며 대국이나 엔진 설정이 바뀌면
  무효화됩니다.
- **작은 화면을 위해 만들었습니다.** RTL 페르시아어와 LTR 영어 UI, 나무 보드 테마,
  로컬에서 생성한 SVG 말 12개, 탭 작업 공간, 터치/드래그 입력, 설치 가능한
  오프라인 PWA.

| 데스크톱 | 모바일 |
| --- | --- |
| ![데스크톱의 분석 작업 공간](../screenshots/desktop-analysis.png) | ![모바일의 분석 보드](../screenshots/mobile-analysis.png) |

## 빠른 시작

[Bun](https://bun.sh)과 Stockfish 바이너리가 필요합니다. Docker는 필요하지 않습니다.

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

<http://127.0.0.1:8787>를 브라우저에서 여세요. 서버는 기본적으로 `127.0.0.1`에만
바인딩하며 (`HOST`와 `PORT`로 변경할 수 있습니다).

Android/Termux에서는:

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

그다음 Chrome에서 `http://127.0.0.1:8787`을 열고 **홈 화면에 추가**를 사용해 PWA를
설치하세요.

유용한 명령:

```bash
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # live UCI checks against Stockfish
bun run build:web        # rebuild the UI bundle only
bun test                 # full test suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

### 엔진 탐색

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish`
→ Termux system path → `/usr/bin/stockfish` → `/usr/local/bin/stockfish` → `PATH`。
탐색 시 `which`를 셸로 실행하지 않습니다. 릴리스된 Stockfish 바이너리는 NNUE 네트워크를
내장하고 있어 별도의 `.nnue` 파일이 필요 없습니다.

## 전체 구조

```
Browser / WebView ──HTTP──▶ Bun server (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA, RTL/LTR UI          /api/* + static files             UCI, one process,
   bundled app.js           serialised analysis queue         MultiPV search
```

테스트된 로직을 호스트로부터 독립적으로 유지하는 두 개의 작은 이음새가 있습니다:

- `src/client/api.ts`는 `/api/*`를 호출하는 유일한 모듈이며, Tauri IPC로
  교체할 수 있습니다.
- `EngineTransport`는 줄 기반이므로 로컬 프로세스, JNI 브리지, wasm 워커 모두
  `UciEngine`을 구동할 수 있습니다.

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

| 엔드포인트 | 용도 |
| --- | --- |
| `GET /api/status` | 엔진 경로, 버전, 연결 상태 |
| `POST /api/analyze` / `POST /api/stop` | 실시간 MultiPV 분석 / 취소 |
| `POST /api/game-analysis/start` `status` `stop` | 전체 대국 검토 작업 |
| `GET /api/games` `POST` | 대국 목록 / 저장 |
| `GET|PUT|PATCH|DELETE /api/games/:id` | 불러오기 / 수정 / 이름 변경 / 삭제 |
| `GET /api/games/:id/pgn` | PGN 내보내기 |
| `GET /api/games/:id/analysis` | 캐시된 검토 |
| `POST /api/pgn/import` | PGN 검증 및 가져오기 |
| `/api/play/*` | 엔진 대국 모드 |
| `/api/wake-lock/*` | 선택적인 Termux wake lock |

UCI 입력은 서버에서 검증됩니다(FEN 전용 위치, 필드 값 제한, 명령 허용 목록). 잘못된
입력은 422를 반환합니다. `curl -sS http://127.0.0.1:8787/api/status`를 시도해 보세요.

## 플랫폼 상태

| 대상 | 상태 |
| --- | --- |
| 브라우저 / PWA (Bun 서버) | 동작함. 설치 가능, 오프라인 셸, localhost를 통한 실시간 엔진 |
| Termux / Android WebView | 동작함. wake lock은 선택 사항 |
| Tauri 2 데스크톱 | 백엔드가 컴파일되고 명령이 테스트되었으나, 전체 종단 간 데스크톱 실행은 아직 검증되지 않음 |
| 독립 실행형 APK | 진행 중. [docs/ANDROID.md](../docs/ANDROID.md) 참조 |

## 문서

- [아키텍처](../docs/ARCHITECTURE.md)
- [프런트엔드 마이그레이션 노트](../docs/FRONTEND-MIGRATION.md)
- [Android 빌드 노트](../docs/ANDROID.md)
- [분류 규칙](../src/classification/README.md)
- [저장 형식](../src/storage/README.md)
- [서버 내부 구조](../src/server/README.md)

## 알려진 제한

- 저장하지 않은 대국의 검토는 메모리에만 존재합니다.
- 저장된 대국은 그 자리에서 덮어써지지 않습니다. 검토 중 수정 내용은 저장할 때까지 메모리에 남습니다.
- Windows 사이드카는 아직 패키징되지 않았습니다. 지원되는 설치 경로는 PWA입니다.
- 데스크톱 앱은 종단 간으로 실행해 보지 않았습니다. 위의 UI 스크린샷은 브라우저/PWA
  인터페이스를 보여줍니다.

## 라이선스

MIT — [LICENSE](../LICENSE) 참조.
