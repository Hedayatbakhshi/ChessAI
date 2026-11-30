#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SDK_ROOT="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Android/Sdk}}"
NDK_ROOT="${ANDROID_NDK_HOME:-${NDK_HOME:-$SDK_ROOT/ndk/27.2.12479018}}"
CACHE="$ROOT/.cache/android-build"
SF_VERSION=sf_19
SF_ROOT="$CACHE/Stockfish-$SF_VERSION"
SF_ARCHIVE="$CACHE/stockfish-19.zip"
NNUE_FILE="$CACHE/nn-1a298aa575a0.nnue"
export PATH="$HOME/.cargo/bin:$PATH"

if [[ ! -d "$NDK_ROOT/toolchains/llvm/prebuilt/linux-x86_64" ]]; then
  echo "Android NDK not found at $NDK_ROOT (set ANDROID_NDK_HOME)." >&2
  exit 1
fi
# SDK platform folders are normally named `android-37`; some installs use
# `android-37.0`. Accept both instead of failing on the directory spelling.
if [[ ! -d "$SDK_ROOT/platforms/android-37" && ! -d "$SDK_ROOT/platforms/android-37.0" ]]; then
  echo "Android SDK platform 37 not found under $SDK_ROOT (expected android-37 or android-37.0)." >&2
  exit 1
fi
if ! command -v rustup >/dev/null 2>&1; then
  echo "Rustup is required; install Rustup and add the Android target first." >&2
  exit 1
fi
if ! command -v cargo-ndk >/dev/null 2>&1 && ! cargo ndk --version >/dev/null 2>&1; then
  echo "cargo-ndk is required (install with: cargo install cargo-ndk)." >&2
  exit 1
fi
if ! command -v cargo-tauri >/dev/null 2>&1 && ! cargo tauri --version >/dev/null 2>&1; then
  echo "Tauri CLI is required (install with: cargo install tauri-cli)." >&2
  exit 1
fi
rustup target add aarch64-linux-android

cd "$ROOT"
bun scripts/build-web.ts

mkdir -p "$CACHE"
if [[ ! -s "$SF_ARCHIVE" ]]; then
  curl -C - -fL --retry 3 https://github.com/official-stockfish/Stockfish/archive/refs/tags/sf_19.zip -o "$SF_ARCHIVE"
fi
if [[ ! -s "$NNUE_FILE" ]]; then
  curl -C - -fL --retry 3 https://tests.stockfishchess.org/api/nn/nn-1a298aa575a0.nnue -o "$NNUE_FILE"
fi
if [[ ! -d "$SF_ROOT/src" ]]; then
  unzip -q "$SF_ARCHIVE" -d "$CACHE"
fi

# Stockfish embeds the NNUE network in the Android executable; no separate
# runtime file lookup is needed on the device.
cp "$NNUE_FILE" "$SF_ROOT/src/nn-1a298aa575a0.nnue"
# Stockfish's upstream NDK make rules currently select API 29 by default.
# Build against API 26 so the engine matches the app's Android 8.0 minimum.
# Match whatever API level the Makefile picked (21/29/…) and force 26.
sed -E -i 's/aarch64-linux-android[0-9]+-clang\+\+/aarch64-linux-android26-clang++/g' "$SF_ROOT/src/Makefile"
export ANDROID_HOME="$SDK_ROOT"
export ANDROID_NDK_HOME="$NDK_ROOT"
export NDK_HOME="$NDK_ROOT"
export PATH="$HOME/.cargo/bin:$NDK_ROOT/toolchains/llvm/prebuilt/linux-x86_64/bin:$PATH"

make -C "$SF_ROOT/src" -j"$(nproc)" build ARCH=armv8 COMP=ndk

ANDROID_APP="$ROOT/src-tauri/gen/android/app"
GENERATE_ANDROID_ICONS=false
if [[ ! -d "$ANDROID_APP" ]]; then
  (cd "$ROOT/src-tauri" && cargo tauri android init --skip-targets-install)
  GENERATE_ANDROID_ICONS=true
fi
ICON_SOURCE="$ROOT/src-tauri/icons/icon.png"
ANDROID_ICON="$ANDROID_APP/src/main/res/mipmap-xxxhdpi/ic_launcher.png"
if [[ "$GENERATE_ANDROID_ICONS" == true || ! -f "$ANDROID_ICON" || "$ICON_SOURCE" -nt "$ANDROID_ICON" ]]; then
  (cd "$ROOT/src-tauri" && cargo tauri icon icons/icon.png --output icons)
fi
MANIFEST="$ANDROID_APP/src/main/AndroidManifest.xml"
if grep -q 'android:extractNativeLibs="true"' "$MANIFEST"; then
  sed -i 's/ android:extractNativeLibs="true"//g' "$MANIFEST"
fi
BUILD_FILE="$ANDROID_APP/build.gradle.kts"
if ! grep -q 'useLegacyPackaging' "$BUILD_FILE"; then
  sed -i '/^android {/a\    packaging {\
        jniLibs {\
            useLegacyPackaging = true\
        }\
    }' "$BUILD_FILE"
fi
mkdir -p "$ANDROID_APP/src/main/jniLibs/arm64-v8a"
install -m 755 "$SF_ROOT/src/stockfish" "$ANDROID_APP/src/main/jniLibs/arm64-v8a/libstockfish.so"

cd "$ROOT/src-tauri"
cargo tauri android build --apk --debug --target aarch64

APK="$(find gen/android/app/build/outputs/apk -type f -name '*.apk' -print -quit)"
if [[ -z "$APK" ]]; then
  echo "Tauri build completed but no APK was found." >&2
  exit 1
fi
mkdir -p "$ROOT/dist"
cp "$APK" "$ROOT/dist/ChessAIAnalyzer-android-debug.apk"
echo "APK: $ROOT/dist/ChessAIAnalyzer-android-debug.apk"
