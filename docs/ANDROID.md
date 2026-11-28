# Android roadmap

Target: a debug APK that runs the existing UI offline and performs real Stockfish
analysis on the device, with no Termux, no Bun server and no Docker.

## Decision

**Tauri 2 Android.** Reuse the TypeScript chess/analysis logic and the Rust back
end. Do not port the app to Kotlin: the tested logic (rules, move
classification, accuracy, clocks, storage semantics, 255 tests) is the expensive
part, and a Kotlin rewrite would re-earn all of it and drift.

Kotlin still appears — Tauri generates a Gradle module — but as wiring, not as
application logic.

## The dependency most roadmaps miss

The UI talks to `/api/*`. On Android there is no Bun server to answer, so the
**in-webview API router is a hard prerequisite**, not desktop polish:

```
web/app.ts ──▶ src/client/api.ts ──▶ in-webview router ──▶ services (TS)
                                                       ├─▶ EngineTransport (wasm)
                                                       └─▶ Storage (Rust commands)
```

Already done: `EngineTransport` seam, `GameStorage`/`AnalysisStorage` seams,
Rust engine + storage commands, and the wasm transport
(`src/engine/wasmEngineTransport.ts`).

Still missing for both desktop and Android:

1. `GameAnalysisService` takes an injected `AnalysisStorage` instead of
   constructing `new AnalysisStore(...)`, and uses `crypto.randomUUID()` instead
   of `node:crypto`.
2. The pure parts of `analysisStore.ts` (`isValidStoredAnalysis`,
   `AnalysisConflictError`, `AnalysisMismatchError`, `analysisMismatchReason`)
   move to a fs-free module.
3. The router: map the 19 API paths to the services, return `Response` objects,
   and install it with `setApiClient(...)` when a Tauri bridge exists.
4. `engine_location` needs an Android branch: return the wasm asset, not a
   desktop sidecar path.

## Phases

### Phase A — toolchain (gate for everything else)

```bash
rustup target add aarch64-linux-android armv7-linux-androideabi
cargo install cargo-ndk
# Android Studio → SDK Platform + NDK + Build Tools; then:
export ANDROID_HOME=$HOME/Android/Sdk
export NDK_HOME=$ANDROID_HOME/ndk/<version>
```

Gate: `cargo ndk -t arm64-v8a -o src-tauri/gen/android/app/src/main/jniLibs build --release` succeeds and `tauri android init` generates the Gradle project.

### Phase B — router (shared with desktop)

Do the four missing items above. Gate: the same UI code runs with
`setApiClient(tauriApiClient)` in a plain browser and completes one analysis.

### Phase C — APK that analyses (wasm)

1. Add the single-threaded `stockfish.js`/wasm build to the bundle.
2. Wrap it in a Worker; pass `wasmEngineTransportFactory` into `UciEngine`.
3. Ship the NNUE net; if the build exposes `EvalFile`, set it explicitly.
4. `tauri android build --debug`, install with `adb install`, test on a real
   ARM64 device.

Gate: from a cold start, `go depth 18` returns a bestmove; game review completes
with no crash; the app works in airplane mode.

### Phase D — native engine (performance)

1. Cross-compile Stockfish for `arm64-v8a` with the NDK.
2. Option 1: ship it as `libstockfish.so` in `jniLibs` with
   `android:extractNativeLibs="true"` and exec it from `nativeLibraryDir`.
   **Verify** on the target API levels and against Play policy before relying on
   it — this is the one step that must not be assumed.
3. Option 2 (if Option 1 is blocked): JNI bridge over Stockfish's UCI loop.
4. Keep wasm as the fallback when the native engine is unavailable.

Gate: native engine is measurably faster than wasm on the same position, with
identical scores at equal depth (a difference means a setup bug, not speed).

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
