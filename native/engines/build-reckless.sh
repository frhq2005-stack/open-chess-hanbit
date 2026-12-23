#!/usr/bin/env bash
set -euo pipefail

# Cross-compile native ARM64 Reckless (Rust NNUE UCI chess engine) for Android.
# Output: native/android/app/src/main/jniLibs/arm64-v8a/libreckless.so
#
# Replaces the old single-shot 905 KB reckless.wasm wrapper with a true,
# multi-threaded, full-UCI native ARMv8.1-A Reckless binary working alongside Stockfish.

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
OUT_DIR="${SCRIPT_DIR}/../android/app/src/main/jniLibs/arm64-v8a"
WORK_DIR="${WORK_DIR:-/tmp/hanbit-build-reckless}"
RECKLESS_REF="${RECKLESS_REF:-main}"
API="${ANDROID_API:-24}"

: "${ANDROID_NDK_HOME:?Set ANDROID_NDK_HOME to your Android NDK directory}"

HOST_TAG="$(uname -s | tr '[:upper:]' '[:lower:]')-x86_64"
TOOLCHAIN="${ANDROID_NDK_HOME}/toolchains/llvm/prebuilt/${HOST_TAG}"
CC="${TOOLCHAIN}/bin/aarch64-linux-android${API}-clang"

mkdir -p "${OUT_DIR}" "${WORK_DIR}"
if [ ! -d "${WORK_DIR}/Reckless" ]; then
  git clone --depth 1 --branch "${RECKLESS_REF}" https://github.com/codedeliveryservice/Reckless.git "${WORK_DIR}/Reckless"
fi

rustup target add aarch64-linux-android

cd "${WORK_DIR}/Reckless"
# the C dependencies (Fathom) must use the NDK compiler too, not the host clang:
# cc-rs looks these names up in several spellings, so all of them are given
# The build script names "clang" itself, so a shim early in PATH is what reaches it
SHIM_DIR="${WORK_DIR}/shim"
mkdir -p "${SHIM_DIR}"
cat > "${SHIM_DIR}/clang" <<SHIM
#!/bin/sh
exec "${CC}" "\$@"
SHIM
chmod +x "${SHIM_DIR}/clang"
# cc-rs derives the tool names from the compiler: the NDK's archiver is llvm-ar
for tool in ar ranlib; do
  cat > "${SHIM_DIR}/aarch64-linux-android-${tool}" <<SHIM
#!/bin/sh
exec "${TOOLCHAIN}/bin/llvm-${tool}" "\$@"
SHIM
  chmod +x "${SHIM_DIR}/aarch64-linux-android-${tool}"
done
PATH="${SHIM_DIR}:${PATH}" \
env CC="${CC}" TARGET_CC="${CC}" CC_aarch64_linux_android="${CC}" "CC_aarch64-linux-android=${CC}" \
  CARGO_TARGET_AARCH64_LINUX_ANDROID_LINKER="${CC}" \
  RUSTFLAGS="-C target-cpu=generic -C target-feature=+neon" \
  cargo build --release --target aarch64-linux-android

BIN="$(find target/aarch64-linux-android/release -maxdepth 1 -type f -executable \( -name 'reckless*' -o -name 'Reckless*' \) | head -n 1)"
if [ -z "${BIN}" ]; then
  echo "ERROR: Could not locate compiled Reckless binary in target/aarch64-linux-android/release" >&2
  exit 1
fi

"${TOOLCHAIN}/bin/llvm-strip" "${BIN}"
cp "${BIN}" "${OUT_DIR}/libreckless.so"
echo "Built ${OUT_DIR}/libreckless.so ($(du -h "${OUT_DIR}/libreckless.so" | cut -f1))"
