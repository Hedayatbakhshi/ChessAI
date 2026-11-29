# Chess AI Analyzer

**离线国际象棋分析与对弈，由真正的本地 Stockfish 引擎驱动。**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

没有云端 API、没有账号、没有 CDN、没有远程字体，也没有模拟引擎。每一次
评估都来自您自己机器上通过 UCI 运行的 Stockfish 进程；国际象棋规则来自
`chess.js`。界面是一个本地 PWA，可在浏览器、Termux 或 Android WebView 中运行。

![Chess AI Analyzer — 带棋盘箭头的实时 MultiPV 分析](../screenshots/desktop-analysis.png)

🌐 **Read in another language:** [فارسی](./README.fa.md) · [English](../README.md) · [العربية](./README.ar.md) · [বাংলা](./README.bn.md) · [Deutsch](./README.de.md) · [Español](./README.es.md) · [Français](./README.fr.md) · [हिन्दी](./README.hi.md) · [Bahasa Indonesia](./README.id.md) · [Italiano](./README.it.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Português](./README.pt.md) · [Русский](./README.ru.md) · [ไทย](./README.th.md) · [Türkçe](./README.tr.md) · [Українська](./README.uk.md) · [Tiếng Việt](./README.vi.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md)

## 为什么你会喜欢它

- **真实引擎，真实深度。** 实时 MultiPV 分析（前 3 条线路）、评估条、彩色
  最佳走法箭头、PV 预览、深度/分数/时间，以及通过单一串行化引擎队列实现的
  可取消搜索。
- **按你的方式对弈。** 人与人、人与引擎，可选棋色和强度等级，带增量的真实
  国际象棋计时器，悔棋和重新开始。
- **复盘每一步。** 全局分析会对每一步进行分类（最佳、优秀、良好、不准确、
  失误、严重失误、错失胜机、精彩），显示双方的准确率，并与 Stockfish 的最佳
  走法进行比较。
- **你的棋局属于你。** 保存、重命名、重播、续弈并将棋局导出为 PGN。分析按
  棋局缓存，并在棋局或引擎设置更改时失效。
- **为小屏幕打造。** 支持 RTL 波斯语和 LTR 英语界面、木质棋盘主题、12 个本地
  生成的 SVG 棋子、标签式工作区、触摸/拖拽输入，以及可安装的离线 PWA。

| 桌面端 | 移动端 |
| --- | --- |
| ![桌面端分析工作区](../screenshots/desktop-analysis.png) | ![移动端分析棋盘](../screenshots/mobile-analysis.png) |

## 快速开始

您需要 [Bun](https://bun.sh) 和一个 Stockfish 可执行文件。不需要 Docker。

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

在浏览器中打开 <http://127.0.0.1:8787>。服务器默认只绑定 `127.0.0.1`
（可通过 `HOST` 和 `PORT` 覆盖）。

在 Android/Termux 上：

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

然后在 Chrome 中打开 `http://127.0.0.1:8787`，并使用**添加到主屏幕**来安装 PWA。

常用命令：

```bash
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # live UCI checks against Stockfish
bun run build:web        # rebuild the UI bundle only
bun test                 # full test suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

### 引擎发现

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish`
→ Termux 系统路径 → `/usr/bin/stockfish` → `/usr/local/bin/stockfish` → `PATH`。
检测过程绝不会通过 shell 调用 `which`。发布的 Stockfish 二进制文件已内置
NNUE 网络，因此不需要单独的 `.nnue` 文件。

## 整体架构

```
Browser / WebView ──HTTP──▶ Bun server (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA, RTL/LTR UI          /api/* + static files             UCI, one process,
   bundled app.js           serialised analysis queue         MultiPV search
```

两个小型接口层使经过测试的逻辑与其宿主环境保持独立：

- `src/client/api.ts` 是唯一调用 `/api/*` 的模块；可以替换为 Tauri IPC。
- `EngineTransport` 基于行处理，因此本地进程、JNI 桥接或 wasm worker 都可以
  驱动 `UciEngine`。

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

| 端点 | 用途 |
| --- | --- |
| `GET /api/status` | 引擎路径、版本和连接状态 |
| `POST /api/analyze` / `POST /api/stop` | 实时 MultiPV 分析 / 取消 |
| `POST /api/game-analysis/start` `status` `stop` | 全局复盘任务 |
| `GET /api/games` `POST` | 列出 / 保存棋局 |
| `GET|PUT|PATCH|DELETE /api/games/:id` | 加载 / 更新 / 重命名 / 删除 |
| `GET /api/games/:id/pgn` | 导出 PGN |
| `GET /api/games/:id/analysis` | 缓存的复盘结果 |
| `POST /api/pgn/import` | 校验并导入 PGN |
| `/api/play/*` | 引擎对弈模式 |
| `/api/wake-lock/*` | 可选的 Termux 唤醒锁 |

UCI 输入在服务器端进行校验（仅接受 FEN 局面、字段有边界限制以及命令白名单）；
无效输入返回 422。可尝试 `curl -sS http://127.0.0.1:8787/api/status`。

## 平台状态

| 目标平台 | 状态 |
| --- | --- |
| 浏览器 / PWA（Bun 服务器） | 可用；可安装、离线外壳、通过 localhost 使用实时引擎 |
| Termux / Android WebView | 可用；唤醒锁为可选项 |
| Tauri 2 桌面端 | 后端可编译且其命令已通过测试；桌面端完整端到端运行尚未验证 |
| 独立 APK | 进行中；参见 [docs/ANDROID.md](../docs/ANDROID.md) |

## 文档

- [架构](../docs/ARCHITECTURE.md)
- [前端迁移说明](../docs/FRONTEND-MIGRATION.md)
- [Android 构建说明](../docs/ANDROID.md)
- [分类规则](../src/classification/README.md)
- [存储格式](../src/storage/README.md)
- [服务器内部实现](../src/server/README.md)

## 已知限制

- 未保存棋局的复盘仅存在于内存中。
- 已保存的棋局不会被原地覆盖；复盘中的修改在保存前仅保留在内存中。
- Windows 辅助程序尚未打包；PWA 是受支持的安装方式。
- 桌面应用尚未经过端到端验证；上方的界面截图展示的是浏览器/PWA 界面。

## 许可证

MIT — 参见 [LICENSE](../LICENSE)。
