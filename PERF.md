# PERF

Performance budgets (section 19.3 of docs/agent/MASTER.md): Android 10, release build.

## Method

Measure on a physical Android 10 device with the release APK installed, in the app, using a trace tool (Android Studio Profiler or systrace) and manual taps on the phone. For each route: load the route, record cold start to a usable board, then while playing a default game record frame rate, longest main-thread task during board use, tap-to-response, quick engine reply time (with node budget and depth reported), and analysis view useful line (within 2 s, stable within 10 s). Memory: total process memory < 500 MB. Screenshots at 360x640 for each route are captured as part of the audit (see ROUTEMAP).

Targets (budgets):

| Measure | Budget |
|---|---|
| Cold start to usable board | < 3 s |
| Tap to visible response / move shown | < 100 ms / < 100 ms |
| Frame rate while animating | at least 50 fps |
| Longest main-thread task during board use | < 50 ms |
| Quick engine reply | within 2 s (node budget, depth reported) |
| Analysis view | useful line within 2 s, stable within 10 s |
| Memory | < 500 MB total |

Depth 18 in 2 s or depth 25 in 10 s on a low-end phone with single-thread WASM is a hypothesis, probably false; measure and report depth, do not promise it. Low-power mode: smaller budgets, no background analysis.

## Measured so far (this environment, not a device)

| Measure | Value | Device |
|---|---|---|
| `npm run build` time | ~57 s | this Linux environment |
| `dist/` total size | ~34 MB | this Linux environment |
| Largest JS chunk | ~914 KB (`dist/assets/index-*.js`) | this Linux environment |
| Pre cache entries (Workbox) | 325 | build output |

These are build-environment numbers, not the device budgets above; the budgets are pending physical Android 10 measurements.

## Pending device measurements

None recorded yet. To fill this table, run on a physical Android 10 device (Oppo F15, Infinix Hot 12, Tecno Pova are the known test phones):

| Measure | Budget | Measured | Device | Date |
|---|---|---|---|---|
| Cold start to usable board | < 3 s | - | - | - |
| Tap to visible response | < 100 ms | - | - | - |
| Frame rate while animating | ≥ 50 fps | - | - | - |
| Longest main-thread task during board use | < 50 ms | - | - | - |
| Quick engine reply | < 2 s | - | - | - |
| Analysis view useful line | < 2 s | - | - | - |
| Analysis view stable | < 10 s | - | - | - |
| Memory | < 500 MB | - | - | - |

## Route screenshots

Capture every route at 360x640 (method in ROUTEMAP). Pending until the dev server preview is available in this environment.
