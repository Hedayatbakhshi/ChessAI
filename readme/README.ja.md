# Chess AI Analyzer

**実際のローカル Stockfish エンジンによる、オフラインのチェス解析・対局。**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

クラウド API、アカウント、CDN、リモートフォント、シミュレートされたエンジンは一切
ありません。すべての評価は UCI 経由で自分のマシン上の Stockfish プロセスから得られ、
チェスのルールは `chess.js` に由来します。インターフェースはローカル PWA で、ブラウザ、
Termux、Android WebView で動作します。

![Chess AI Analyzer — ボード上の矢印付きライブ MultiPV 解析](../screenshots/desktop-analysis.png)

🌐 **Read in another language:** [فارسی](./README.fa.md) · [English](../README.md) · [العربية](./README.ar.md) · [বাংলা](./README.bn.md) · [Deutsch](./README.de.md) · [Español](./README.es.md) · [Français](./README.fr.md) · [हिन्दी](./README.hi.md) · [Bahasa Indonesia](./README.id.md) · [Italiano](./README.it.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Português](./README.pt.md) · [Русский](./README.ru.md) · [ไทย](./README.th.md) · [Türkçe](./README.tr.md) · [Українська](./README.uk.md) · [Tiếng Việt](./README.vi.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md)

## このアプリが気に入る理由

- **本物のエンジン、本物の深さ。** ライブ MultiPV 解析（上位 3 行）、評価バー、色付きの
  最善手矢印、PV プレビュー、深さ/スコア/時間、そして 1 つのシリアライズされた
  エンジンキューによるキャンセル可能な探索。
- **好きなようにプレイ。** 人対人または人対エンジン、色と強さのレベルを選択可能、
  インクリメント付きの本格的なチェス時計、元に戻す操作と再開。
- **すべての手をレビュー。** 全ゲームの解析は各手を分類し（最善、優秀、良好、不正確、
  ミス、大ミス、見逃した勝ち、華麗な手）、両者の精度を表示し、Stockfish の最善手と
  比較します。
- **対局は自分のもの。** 保存、名前変更、再生、再開、PGN へのエクスポート。
  解析は対局ごとにキャッシュされ、対局やエンジン設定が変更されると
  無効になります。
- **小さな画面のために。** RTL のペルシャ語と LTR の英語 UI、木目調ボードのテーマ、
  ローカルで生成された 12 個の SVG 駒、タブ式ワークスペース、タッチ/ドラッグ入力、
  インストール可能なオフライン PWA。

| デスクトップ | モバイル |
| --- | --- |
| ![デスクトップでの解析ワークスペース](../screenshots/desktop-analysis.png) | ![モバイルでの解析ボード](../screenshots/mobile-analysis.png) |

## クイックスタート

[Bun](https://bun.sh) と Stockfish のバイナリが必要です。Docker は不要です。

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

<http://127.0.0.1:8787> をブラウザで開きます。サーバーは既定では `127.0.0.1` にのみ
バインドします（`HOST` と `PORT` で変更できます）。

Android/Termux では：

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

次に Chrome で `http://127.0.0.1:8787` を開き、**ホーム画面に追加**して PWA を
インストールします。

便利なコマンド：

```bash
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # live UCI checks against Stockfish
bun run build:web        # rebuild the UI bundle only
bun test                 # full test suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

### エンジンの検出

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish`
→ Termux system path → `/usr/bin/stockfish` → `/usr/local/bin/stockfish` → `PATH`。
検出時に `which` をシェルから実行することはありません。リリース版の Stockfish バイナリは
NNUE ネットワークを内蔵しているため、別途 `.nnue` ファイルは不要です。

## 全体の構成

```
Browser / WebView ──HTTP──▶ Bun server (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA, RTL/LTR UI          /api/* + static files             UCI, one process,
   bundled app.js           serialised analysis queue         MultiPV search
```

テスト済みのロジックをホストから独立させる、2 つの小さな継ぎ目があります:

- `src/client/api.ts` は `/api/*` を呼び出す唯一のモジュールで、Tauri IPC に
  差し替えられます。
- `EngineTransport` は行ベースなので、ローカルプロセス、JNI ブリッジ、wasm ワーカーの
  いずれでも `UciEngine` を動かせます。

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

| エンドポイント | 目的 |
| --- | --- |
| `GET /api/status` | エンジンのパス、バージョン、接続状態 |
| `POST /api/analyze` / `POST /api/stop` | ライブ MultiPV 解析 / キャンセル |
| `POST /api/game-analysis/start` `status` `stop` | 全ゲームのレビュージョブ |
| `GET /api/games` `POST` | 対局の一覧 / 保存 |
| `GET|PUT|PATCH|DELETE /api/games/:id` | 読み込み / 更新 / 名前変更 / 削除 |
| `GET /api/games/:id/pgn` | PGN のエクスポート |
| `GET /api/games/:id/analysis` | キャッシュ済みのレビュー |
| `POST /api/pgn/import` | PGN の検証とインポート |
| `/api/play/*` | エンジンとの対局モード |
| `/api/wake-lock/*` | オプションの Termux wake lock |

UCI 入力はサーバー側で検証されます（FEN のみの局面、フィールドの上限、コマンドのホワイトリスト）。
無効な入力には 422 を返します。`curl -sS http://127.0.0.1:8787/api/status` を試してください。

## プラットフォームの状況

| 対象 | 状態 |
| --- | --- |
| ブラウザ / PWA（Bun サーバー） | 動作可。インストール可能、オフラインシェル、localhost 経由のライブエンジン |
| Termux / Android WebView | 動作可。wake lock は任意 |
| Tauri 2 デスクトップ | バックエンドはコンパイルされ、コマンドのテストも済んでいますが、完全なエンドツーエンドのデスクトップ実行は未検証です |
| スタンドアロン APK | 開発中。[docs/ANDROID.md](../docs/ANDROID.md) を参照 |

## ドキュメント

- [アーキテクチャ](../docs/ARCHITECTURE.md)
- [フロントエンド移行ノート](../docs/FRONTEND-MIGRATION.md)
- [Android ビルドノート](../docs/ANDROID.md)
- [分類ルール](../src/classification/README.md)
- [ストレージ形式](../src/storage/README.md)
- [サーバーの内部構造](../src/server/README.md)

## 既知の制限

- 未保存の対局のレビューはメモリ上にのみ保持されます。
- 保存済みの対局はその場で上書きされません。レビューの編集内容は保存されるまでメモリに残ります。
- Windows のサイドカーはまだパッケージ化されていません。サポートされているインストール方法は PWA です。
- デスクトップアプリはエンドツーエンドで動作確認されていません。上の UI スクリーンショットは
  ブラウザ/PWA のインターフェースを示しています。

## ライセンス

MIT — [LICENSE](../LICENSE) を参照してください。
