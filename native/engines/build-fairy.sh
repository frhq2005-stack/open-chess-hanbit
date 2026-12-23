#!/usr/bin/env bash
set -euo pipefail

# Cross-compile native ARM64 Fairy-Stockfish for Android (all 18 variants & crowded positions).
# Output: native/android/app/src/main/jniLibs/arm64-v8a/libfairy_stockfish.so
#
# Replaces the old single-threaded fairy-stockfish.wasm (which killed the worker on cancel)
# with a real multi-threaded native UCI executable supporting proper `stop`.

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
OUT_DIR="${SCRIPT_DIR}/../android/app/src/main/jniLibs/arm64-v8a"
WORK_DIR="${WORK_DIR:-/tmp/hanbit-build-fairy}"
FAIRY_REF="${FAIRY_REF:-master}"
API="${ANDROID_API:-24}"

: "${ANDROID_NDK_HOME:?Set ANDROID_NDK_HOME to your Android NDK directory}"

HOST_TAG="$(uname -s | tr '[:upper:]' '[:lower:]')-x86_64"
TOOLCHAIN="${ANDROID_NDK_HOME}/toolchains/llvm/prebuilt/${HOST_TAG}"
CXX="${TOOLCHAIN}/bin/aarch64-linux-android${API}-clang++"

mkdir -p "${OUT_DIR}" "${WORK_DIR}"
if [ ! -d "${WORK_DIR}/Fairy-Stockfish" ]; then
  git clone --depth 1 --branch "${FAIRY_REF}" https://github.com/fairy-stockfish/Fairy-Stockfish.git "${WORK_DIR}/Fairy-Stockfish"
fi

cd "${WORK_DIR}/Fairy-Stockfish/src"
# Android's pthreads live in libc: the NDK has no libpthread, so the link would fail
sed -i 's/-lpthread//g' Makefile
make clean || true
make -j"$(nproc)" build ARCH=armv8 COMPCXX="${CXX}" \
  all=yes largeboards=yes \
  EXTRACXXFLAGS="-O3 -march=armv8.1-a -fPIE" \
  EXTRALDFLAGS="-pie -static-libstdc++"

"${TOOLCHAIN}/bin/llvm-strip" stockfish
cp stockfish "${OUT_DIR}/libfairy_stockfish.so"
echo "Built ${OUT_DIR}/libfairy_stockfish.so ($(du -h "${OUT_DIR}/libfairy_stockfish.so" | cut -f1))"
