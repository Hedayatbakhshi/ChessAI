# Android APK

Target: a debug APK that runs the existing UI offline and performs real Stockfish
analysis on the device, with no Termux, no Bun server and no Docker.

## Decision

**Tauri 2 Android.** Reuse the TypeScript chess/analysis logic and the Rust back
end. Do not port the app to Kotlin: the tested logic (rules, move
classification, accuracy, clocks, storage semantics, 255 tests) is the expensive
part, and a Kotlin rewrite would re-earn all of it and drift.

Kotlin still appears — Tauri generates a Gradle module — but as wiring, not as
application logic.

## App wiring

The UI talks to `/api/*`. On Android there is no Bun server to answer, so the
**in-webview API router is a hard prerequisite**, not desktop polish:

```
web/app.ts ──▶ src/client/api.ts ──▶ in-webview router ──▶ services (TS)
                                                       ├─▶ EngineTransport (wasm)
                                                       └─▶ Storage (Rust commands)
```

The webview uses `src/client/tauriApi.ts` to connect the existing TypeScript
services to Tauri IPC and app-private storage. Rust supplies the engine process
and file commands. The Android config sets API 26 (Android 8.0) as the minimum.

The bundled UI is a classic script for older Android System WebView versions.
The Tauri API adapter covers analysis, game review, play mode, PGN import/export,
and saved games. Game and analysis records persist under Android app data.

## Phases

### Build the APK

```bash
rustup target add aarch64-linux-android
cargo install cargo-ndk
# Install Android SDK platform 37 and NDK r27c; then:
export ANDROID_HOME=$HOME/Android/Sdk
export NDK_HOME=$ANDROID_HOME/ndk/27.2.12479018
cargo install tauri-cli
bun run build:android
```

The script builds the web bundle, embeds Stockfish 19 and its NNUE network in an
ARM64 Android executable, generates the Gradle project, and creates
`dist/ChessAIAnalyzer-android-debug.apk`. It uses `libstockfish.so` from
`nativeLibraryDir`; the executable is never copied to writable app storage.

### Current gate

The APK still needs a full build and installation check. Confirm on Android 8
and a current ARM64 device that Stockfish launches from `nativeLibraryDir`, live
analysis and full game review work offline, and saved data survives a restart.
No Android support claim should be made before those checks pass.

## Constraints to design around

- Android forbids executing binaries from app-writable storage (W^X, API 29+).
- Phone defaults should be conservative: `Threads=2`, `Hash=128`, `MultiPV=3`,
  depth ~18, and background analysis off.
- Battery: stop the engine when leaving the analysis screen; never keep two
  engines alive (`AnalysisService`'s serialized queue already enforces one).
- App-private storage for games and analyses; `data/` in the repo is
  project-local only.

## Definition of done

- APK installs and runs offline on a real ARM64 device.
- One live analysis and one full game review complete with real engine output.
- Saved games and analyses survive an app restart.
- No Bun process, no localhost port, no Termux dependency.
- Existing 255 tests still pass; new transport/router code is covered by tests.

## Do not

- Do not port working logic to Kotlin.
- Do not fake engine output to make a demo pass.
- Do not claim Android support before it runs on a real device.
