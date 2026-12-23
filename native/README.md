# Hanbit Native (Android ARM64 + Rust Core + Dual Engine)

Zero-WebView, zero-WASM native Android port of **Open Chess / Hanbit Chess**.

## Why This Exists (Audit of Previous Attempts)

1. **`open-chess-hanbit` (GitHub main):** Capacitor 9 WebView wrapper running single-threaded `stockfish-19-lite-single.wasm` and single-threaded `fairy-stockfish.wasm` (cancelling a search killed and restarted the worker). **Reckless was not present in the repo.**
2. **`Hanbit-Chess-0.16.0-debug.apk`:** Had an uncommitted 905 KB `reckless.wasm` behind a minimal single-shot wrapper (`rl_alloc`, `rl_set_position`, `rl_analyze`, `rl_out` returning `score|uci`) — **no full UCI, no MultiPV, no streaming `info`, no cancellation, no repetition history, no Stockfish coordination.**
3. **`Hanbit-Native-debug.apk`:** Started a bare skeleton (`app.hanbit.app`) with only 4 JNI functions (`legalMoves`, `play`, `bestMove`, `analyze`).

## New Architecture

```
native/
├── rust/
│   ├── hanbit-core/     # Pure-Rust zero-dep chess rules, FEN/SAN/PGN, exact Lichess
│   │                    # win% & accuracy, brilliant/blunder classifier, Elo/Glicko,
│   │                    # opening book, puzzles, Supabase LWW sync model
│   ├── hanbit-engine/   # Unified EngineBackend trait + SubprocessUciEngine for
│   │                    # Stockfish 19, Reckless (Rust NNUE), and Fairy-Stockfish.
│   │                    # Includes EngineRouter, HardwareBudget (thermal/battery),
│   │                    # DualEngineAnalyzer (Stockfish + Reckless consensus!),
│   │                    # and hybrid NNUE asset verification.
│   └── hanbit-ffi/      # Panic-safe C-ABI + zero-dep Android JNI bridge -> libhanbit_ffi.so
├── engines/
│   ├── build-stockfish.sh   # Android NDK ARMv8.1-A+dotprod -> libstockfish.so
│   ├── build-reckless.sh    # Rust aarch64-linux-android -> libreckless.so
│   ├── build-fairy.sh       # Android NDK ARMv8.1-A (18 variants) -> libfairy_stockfish.so
│   └── nnue-manifest.json   # Hybrid on-device NNUE download manifest (SHA-256 verified)
└── android/                 # Pure Kotlin + Jetpack Compose app (app.hanbit.chess)
    └── app/src/main/kotlin/app/hanbit/chess/
        ├── core/            # HanbitNative JNI, Models, EngineService, Preferences, Haptics
        └── ui/              # DESIGN.md tokens, 120Hz BoardCanvas (4x5..10x8 + L-arrows),
                             # EvalStrip, PlayerBar, MoveStrip, QualityBadge, Screens
```

## Android 10+ W^X Engine Packaging

All 3 engines run as real multi-threaded ARM64 executables packaged in `app/src/main/jniLibs/arm64-v8a/`:
- `libstockfish.so` — Stockfish 19 (supports `UCI_LimitStrength`, `UCI_Elo`, `Skill Level`, `MultiPV`, `SyzygyPath`, `UCI_ShowWDL`)
- `libreckless.so` — Reckless pure-Rust NNUE (supports `MultiPV`, `UCI_Chess960`, `SyzygyPath`, `UCI_ShowWDL`)
- `libfairy_stockfish.so` — Fairy-Stockfish (automatic fallback for all 18 variants & crowded material counts Stockfish/Reckless refuse)

`useLegacyPackaging = true` and `android:extractNativeLibs="true"` ensure Android extracts them with `+x` into `applicationInfo.nativeLibraryDir`.

### Using Your Existing Pre-Built Stockfish Binary Right Now

The `libstockfish.so` (97 MB ARM64 Stockfish 19 with `nn-1a298aa575a0.nnue` baked in) already in `/storage/emulated/0/Download/opencode/libstockfish.so` drops directly into:

```bash
mkdir -p native/android/app/src/main/jniLibs/arm64-v8a
cp /storage/emulated/0/Download/opencode/libstockfish.so \
   native/android/app/src/main/jniLibs/arm64-v8a/libstockfish.so
```

`EngineService` automatically detects embedded NNUE weights on binaries > 30 MB so it skips downloading the net twice.

## Building & Testing

### 1. Rust core & tests (works anywhere with `cargo`)
```bash
cd native/rust
cargo test --workspace
```

### 2. Full signed ARM64 APK (automated CI)
Trigger `.github/workflows/native-android.yml` on GitHub Actions to:
1. Run `cargo test --workspace`
2. Build `libhanbit_ffi.so`
3. Build `libstockfish.so` (hybrid `EMBED_NNUE=no` by default, or `yes` for fully embedded)
4. Build `libreckless.so` (from `codedeliveryservice/Reckless`)
5. Build `libfairy_stockfish.so` (from `fairy-stockfish/Fairy-Stockfish`)
6. Package the native `arm64-v8a` APK and upload it as an artifact.

## Dual-Engine Consensus (Stockfish + Reckless)

Select **Dual Consensus** in Analysis or Settings:
- `EngineService.analyzeDualConsensus()` runs Stockfish & Reckless **in parallel coroutines**, splitting the phone's thread & hash budget safely.
- Rust `DualAnalysisResult::combine()` computes a **depth-weighted win% consensus score**, checks best-move agreement, and flags **critical disagreements** (`win_delta >= 7.5%` and different best moves) — rendered with **green (Stockfish)** and **teal (Reckless)** arrows directly on the 120Hz board.

## License

GPL-3.0-or-later (compatible with Open Chess, Stockfish, Reckless, and Fairy-Stockfish).

## Next Phases

- **Phase 2:** Bundle cburnett VectorDrawable piece sprites, 4 existing `SoundPool` packs (`wood`, `piano`, `futuristic`, `nes`), and wire the 15 MB Lichess puzzle DB + 600 KB openings into SQLite/binary index.
- **Phase 3:** Full Game Review pipeline (background review queue with Stockfish+Reckless consensus, EvalGraph Canvas, coach explanations, retry mistakes, PGN export).
- **Phase 4:** League (Glicko/Elo rivals), Clones, Challenges, Weaknesses, Goals, all 8 i18n string catalogs, Lichess/chess.com API importer, and optional Supabase LWW sync.
