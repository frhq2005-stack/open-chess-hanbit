#!/usr/bin/env bash
set -euo pipefail

# Cross-compile native ARM64 Stockfish 19 for Android (W^X-compliant libstockfish.so).
# Requires ANDROID_NDK_HOME (r26d+ / r27+ recommended).
#
# Output: native/android/app/src/main/jniLibs/arm64-v8a/libstockfish.so
#
# TIP: Pass EMBED_NNUE=no to build a tiny (~1.5 MB) binary and download the NNUE
# net once on-device via EngineAssetManager (hybrid APK mode). Pass EMBED_NNUE=yes
# for a self-contained ~97 MB offline binary.

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
OUT_DIR="${SCRIPT_DIR}/../android/app/src/main/jniLibs/arm64-v8a"
WORK_DIR="${WORK_DIR:-/tmp/hanbit-build-stockfish}"
SF_REF="${SF_REF:-sf_17.1}"
EMBED_NNUE="${EMBED_NNUE:-no}"
API="${ANDROID_API:-24}"

: "${ANDROID_NDK_HOME:?Set ANDROID_NDK_HOME to your Android NDK directory}"

HOST_TAG="$(uname -s | tr '[:upper:]' '[:lower:]')-x86_64"
TOOLCHAIN="${ANDROID_NDK_HOME}/toolchains/llvm/prebuilt/${HOST_TAG}"
CXX="${TOOLCHAIN}/bin/aarch64-linux-android${API}-clang++"

mkdir -p "${OUT_DIR}" "${WORK_DIR}"
if [ ! -d "${WORK_DIR}/Stockfish" ]; then
  git clone --depth 1 --branch "${SF_REF}" https://github.com/official-stockfish/Stockfish.git "${WORK_DIR}/Stockfish"
fi

cd "${WORK_DIR}/Stockfish/src"
# Android's pthreads live in libc: the NDK has no libpthread, so the link would fail
sed -i 's/-lpthread//g' Makefile
make clean || true

if [ "${EMBED_NNUE}" = "yes" ]; then
  make -j"$(nproc)" build ARCH=armv8-dotprod COMPCXX="${CXX}" \
    EXTRACXXFLAGS="-O3 -march=armv8.1-a+dotprod -fPIE" \
    EXTRALDFLAGS="-pie -static-libstdc++"
else
  make -j"$(nproc)" build ARCH=armv8-dotprod COMPCXX="${CXX}" \
    EXTRACXXFLAGS="-O3 -march=armv8.1-a+dotprod -fPIE -DNNUE_EMBEDDING_OFF" \
    EXTRALDFLAGS="-pie -static-libstdc++"
fi

"${TOOLCHAIN}/bin/llvm-strip" stockfish
cp stockfish "${OUT_DIR}/libstockfish.so"
echo "Built ${OUT_DIR}/libstockfish.so ($(du -h "${OUT_DIR}/libstockfish.so" | cut -f1))"
