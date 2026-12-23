# Hanbit Chess — the complete web application

An exhaustive description of the **original web UI app** (the React + TypeScript PWA and its Capacitor Android wrapper), its architecture, its data, how it is built, and its size. This is the "golden" reference against which the separate zero-WebView native rebuild in `native/` is measured.

Everything below was read from `main` at commit `0bba441` (`v0.16.0`, 20 December 2026), then verified by building and testing that tree locally. Where a number is a measurement rather than a design constant, it is labelled as such.

---

## 1. Identity and provenance

| | |
|---|---|
| Package name | `open-chess` (`private: true`) |
| Product / brand | Hanbit Chess (formerly Open Chess; `PRODUCT.md` still records the earlier brand commitment) |
| Version | `0.16.0` (from `package.json`; `versionCode` for Android derived as `major*1000000 + minor*1000 + patch` = `16000`) |
| Commit documented | `0bba441` on `main`, 2026-12-20 |
| Upstream | `https://github.com/jupiutrera/open-chess` |
| This fork | `https://github.com/frhq2005-stack/open-chess-hanbit` (PR #9 is the separate native rebuild) |
| Deployed web app | `https://jupiutrera.github.io/open-chess/` (GitHub Pages, from `dist/`) |
| License | **GPL-3.0-or-later** (`LICENSE`), required because `chessground` is GPL-3.0 |
| Price / account | Free, no ads, no subscription, no account required; everything runs on the user's device |
| Web app identity shown in Settings → About | `Hanbit 0.16.0 · <short git commit>` (`__VERSION__` / `__COMMIT__` injected by `vite.config.ts` via `src/build.d.ts`, rendered in `src/features/profile/SettingsPage.tsx`) |
| PWA manifest | `dist/manifest.webmanifest`: `Hanbit Chess`, `short_name: Hanbit`, `display: standalone`, `theme_color: #0b0910`, `background_color: #0b0910`, `lang: es`, icons 192/512/maskable/SVG |

**What it is not:** online play against people is explicitly out of scope (`PRODUCT.md`). Network access only *enriches* (opening explorer stats, tablebase, game import from chess.com/Lichess, optional Supabase sync, optional AI coach). Core chess, review, puzzles, lessons and bots work offline.

**Important branch note:** the working branch `native-app` in this checkout is an earlier snapshot of the web app (it predates the coach, curriculum, traps, Reckless WASM, cross-origin isolation and design audit). The real production web app is `main`. This document describes `main`; the separate native app lives in `native/` and is documented in `native/docs/parity-checklist.md`.

---

## 2. Product thesis and principles

From `PRODUCT.md`, `DESIGN.md` and `README.md`:

- **The board is the product; chrome must not compete with it.** Dark chrome, quiet panels, one accent colour used only for acting.
- **Everything is free and unlimited.** No gates on game review, puzzles, lessons, opening trainer, variants or assists.
- **Fast from "game ended" to "what did I do wrong".** One shared game screen and one shared review screen across every way of playing.
- **Local-first, offline-capable.** Data in IndexedDB; engines are WASM on the device.
- **Comfortable for hours.** Low glare, calm 150–250 ms motion, readable tabular numbers, WCAG AA contrast, `prefers-reduced-motion`, keyboard play on desktop, 44 px touch targets.
- **Category standard, own identity.** Familiar chess-app layout and Lichess-level analysis clarity, but no copied logos, trademarks, feature names or trade dress; move-quality badges use their own shapes, glyphs and colours.

Positioning: a self-owned chess training tool for a small circle of club/intermediate players, Spanish-speaking first, who would otherwise pay for chess-site subscriptions. No invented user counts or testimonials (`PRODUCT.md`: "Evidence on hand: none").

---

## 3. Architecture

### 3.1 High-level data flow

```mermaid
flowchart LR
  UI["React 19 + chessground<br/>(screens, board, UI kit)"] --> CJ["chess.js 1.4<br/>rules, PGN, FEN"]
  UI --> SF["Stockfish 19 WASM<br/>Web Worker (threaded when isolated)"]
  UI --> RK["Reckless WASM<br/>Web Worker (fast evals)"]
  UI --> FS["Fairy-Stockfish + ffish WASM<br/>18 variants + variant rules"]
  UI --> DB[("IndexedDB · Dexie 4<br/>7 tables")]
  DB <-.->|optional| SB[("Supabase<br/>1 records table + RLS")]
  UI --> DATA["public/data + public/opening-packs<br/>static CC0 / public datasets"]
  UI -.->|online only| API["chess.com API · Lichess API<br/>explorer · tablebase · LLM coach"]
```

Everything between the UI and the engines is synchronous-feeling but non-blocking: Stockfish, Reckless and Fairy-Stockfish each live in a Web Worker (`src/engine/uci.ts`, `src/engine/recklessWorker.ts`, `src/features/variants/fairyEngine.ts`). The UI thread only renders and dispatches UCI or FEN/depth messages.

### 3.2 Directory and module map

Measured on `main` (`0bba441`): **42,169 lines** of TypeScript/TSX/CSS under `src/`, plus 8 JSON translation files in `src/i18n/`, plus SVG/WebP assets in `src/assets/`.

| Directory | Line count (TS/TSX/CSS) | Role |
|---|---:|---|
| `src/features/` | 32,265 | All 21 feature verticals (screens + feature-specific logic) |
| `src/i18n/` | 13,872 | 8 UI locales × 975 strings + 5 translated content overlays + i18next setup + Polish plurals |
| `src/ui/` | 1,906 | App shell, `HashRouter`, desktop rail / mobile bottom bar / More sheet, shared kit, overlays, update banner, error boundary |
| `src/chess/` | 1,827 | Shared chess logic: `useGame`, `useClock`, quality types, sounds, PGN, openings book lookup, tactics, material, util |
| `src/board/` | 1,718 | `Board` (chessground wrapper), `AnnotatedBoard` (marking layer), `VariantBoard`, `BoardLayout`, eval bar, move list, player bar, premoves, geometry, brushes, speech |
| `src/engine/` | 1,179 | UCI client, Stockfish host, Reckless host, crowded-position routing, info parsing, material rules |
| `src/sync/` | 688 | Supabase push/pull runner, cursors, LWW merge, full backup export/import |
| `src/db/` | 544 | Dexie schema, game queries, opening-pack catalog, monotonic stamp |
| `src/assets/` | 236 | 75 portrait files: 72 SVG (12 named bots + 12 generated league rivals, each in 3 moods) + 3 Stockfish WebP |
| root `src/` | ~90 | `main.tsx`, `App.tsx`, `settings.ts`, `styles.css` (1,070 lines), `pieces.css` (109 generated lines) |

Feature verticals (files / TS lines):

| Feature dir | Files | Lines | What lives there |
|---|---:|---:|---|
| `play/` | 56 | 5,721 | Bot hub, game screen, local 2-player, setup, clocks, challenges, bots, chat, assists, saved/live games, shared `game/` hooks and panel |
| `review/` | 29 | 3,819 | Full-game engine pass, classification, eval graph, explanations, retry, partial resume, PGN/video export, `VideoExport/` |
| `variants/` | 26 | 3,535 | 18-variant catalog + custom `variants.ini`, `VariantBoard`, Fairy-Stockfish UCI + ffish rules, variant assists, review, PGN import |
| `endgames/` | 4 | 3,001 | 26 endgame techniques, guided lessons and 3 practice levels each, catalogue |
| `puzzles/` | 22 | 2,215 | Rated/daily/rush/streak/mistakes trainers, Glicko-2, theme scheduling, puzzle bucket loader |
| `openings/` | 20 | 3,397 | Explorer, 52-course library, SM-2 repertoire trainer, guided opening lessons, traps tab, coverage, favourites |
| `profile/` | 7 | 1,602 | Profile stats, games list, rating chart, Settings/About |
| `import/` | 6 | 1,247 | chess.com / Lichess account import, PGN paste/file, Android Share intake, variant PGN |
| `analysis/` | 8 | 1,033 | Live engine board, up to 3 lines, board editor, tablebase panel, review handoff |
| `league/` | 5 | 971 | Generated rivals, Glicko league rating, rival games |
| `clone/` | 5 | 909 | Building bots that imitate a real player from their public games |
| `lessons/` | 4 | 832 | 16 interactive lessons + player |
| `weaknesses/` | 10 | 1,054 | Mistake profile, radar chart, recommendations, weekly puzzle plan |
| `accounts/` | 7 | 634 | Public chess.com / Lichess rating panels and recent games |
| `coach/` | 9 | 572 | Speaking move commentator / chat via OpenAI-compatible endpoints, 7 provider presets, session-only key |
| `traps/` | 5 | 474 | 332-trap catalogue and trap lesson player |
| `curriculum/` | 3 | 399 | Coherent opening → traps → middlegame → endgame learning path with progress tracking |
| `goals/` | 3 | 330 | Three daily goals, streak, badges |
| `middlegame/` | 4 | 234 | 120 middlegame puzzles bundled by opening family, played as lesson lines |
| `audit/` | 2 | 169 | Static audit of every lesson/position dataset: invalid FEN, two kings, capturable king, illegal moves |
| `home/` | 1 | 117 | One primary action, one "keep going" list, recent games |

### 3.3 Routing and navigation

`src/ui/routes.ts` is the **single declaration** of every screen. `App.tsx`, `Layout.tsx`, `useRouteChange.ts`, the desktop rail, mobile bottom bar, More sheet and tab titles all derive from `APP_ROUTES`. React Router uses `HashRouter` (so GitHub Pages and `file://`-style Capacitor loading work without server rewrites); almost every screen is `React.lazy()` with a board/hub/setup skeleton placeholder.

There are **34 route entries**: 15 navigation roots, 18 sub-screens, and one `*` catch-all:

**Navigation roots (15):**

| Path | Nav group | Mobile placement |
|---|---|---|
| `/` (Home) | — (home) | bar |
| `/play` | play | more |
| `/curriculum` | learn | more |
| `/league` | play | more |
| `/variants` | play | more |
| `/puzzles` | progress | bar |
| `/lessons` | learn | more |
| `/openings` | learn | more |
| `/endgames` | learn | more |
| `/traps` | learn | more |
| `/analysis` | play | more |
| `/games` | progress | more |
| `/import` | progress | more |
| `/profile` | settings | more |
| `/settings` | settings | more |

Nav groups in order: **Play, Learn, Progress, Settings**. Desktop uses a 168 px left rail with icon + label (Home first; Profile and Settings pinned at the bottom). Mobile uses a fixed 3-item bottom bar — Home, Puzzles, More — plus a scrollable More sheet with a header, close button and group dividers containing all other destinations. The active item gets a raised background, bold label, 3 px accent bar and `aria-current="page"`.

**Sub-screens (18):**

`/play/bot/:botId`, `/play/local`, `/variants/:id`, `/variants/:id/play`, `/review/:id`, `/training`, `/goals`, `/clones`, `/puzzles/rated`, `/puzzles/daily`, `/puzzles/rush/:mode` (rush 3 min / 5 min / survival / streak), `/puzzles/mistakes`, `/openings/trainer/:color`, `/openings/lesson/:packId`, `/middlegame/:puzzleId`, `/traps/:trapId`, `/lessons/:id`, `/endgames/:id`, and `*` (NotFound).

Every sub-screen declares a `section` so the shell highlights the nav item it came from: league games → `/league`, variant setup/play → `/variants`, bots/challenges/clones/2-player → `/play`, review → `/games`, training/goals → `/`. Lesson routes remount on `:id` change so state never leaks between lessons.

**App shell (`App.tsx`):** applies settings to `<html>` (`data-theme`, `data-contrast`, `data-board`, `data-pieces`, `lang`), starts optional sync, requests persistent storage, preloads the chosen sound set on first gesture, syncs the Capacitor status bar colour to `--bg-rail`, handles Android `backButton` (close top sheet → router back → `exitApp`), receives Android Share intents and routes shared PGNs to `/import`, and renders `Toaster` + `UpdateBanner`.

---

## 4. Build, toolchain and deployment

### 4.1 Stack (`package.json`)

- **Runtime:** Node ≥ 24, React 19.3, react-dom 19.3, react-router-dom 7.18, TypeScript 7.0
- **Build:** Vite 8.4, `@vitejs/plugin-react` 6.3, Tailwind CSS 4.3 (`@tailwindcss/vite`), `vite-plugin-pwa` 2.0 (Workbox), `oxlint` 1.96
- **Chess:** `@lichess-org/chessground` 10.5 (board UI), `chess.js` 1.4 (legal moves, PGN/FEN), `stockfish` 19.0.1 (WASM engine), Stockfish/Fairy-Stockfish/Reckless WASM binaries checked into `public/`
- **State & data:** `zustand` 5.1 (settings, sync state, toasts, update banner), `dexie` 4.4 + `dexie-react-hooks` 4.4 (IndexedDB), `i18next` 27 + `react-i18next` 18, `@supabase/supabase-js` 2.120 (dynamically imported only when configured)
- **Icons & fonts:** `@phosphor-icons/react` 2.1 (one family, bold idle / fill active), `@fontsource-variable/geist` and `geist-mono` (self-hosted OFL)
- **Native wrapper:** `@capacitor/*` 9.2 (core, android, app, filesystem, haptics, share, splash-screen, status-bar), `@capacitor/cli`
- **Tests:** `vitest` 5.1, `@playwright/test` 1.65
- **Data generation (dev):** `@dicebear/core` + `@dicebear/open-peeps` (bot avatars)

### 4.2 Commands

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server (with cross-origin isolation headers) |
| `npm run prebuild` / `postinstall` | `scripts/copy-engine.mjs` copies both Stockfish 19 lite WASM builds into `public/stockfish/` |
| `npm run build` | `tsc -b && vite build`; generates `dist/`, `sw.js`, `sw-warm.js`, `manifest.webmanifest`, injects `__VERSION__`/`__COMMIT__` and CSP |
| `npm run typecheck` | `tsc -b` |
| `npm run lint` | `oxlint` |
| `npm test` | `vitest run` |
| `npm run e2e` | Playwright, 12 spec files |
| `npm run android` | `npm run build && npx cap sync android` |
| `npm run data:{openings,puzzles,avatars,sounds,traps,chessreps,coverage,middlegame,endgames}` | Rebuild the static datasets in `public/` from their public sources |

### 4.3 Key `vite.config.ts` decisions

- **CSP injected into `index.html` at build time:** `default-src 'self'`; `script-src 'self' 'wasm-unsafe-eval'`; `worker-src 'self' blob:`; `style-src 'self' 'unsafe-inline'` (board square styles and transforms); `img-src 'self' data: blob:`; `font-src 'self' data:`; `media-src 'self' data: blob:`; `connect-src` limited to self, Lichess, `explorer.lichess.ovh`, `tablebase.lichess.ovh`, `api.chess.com`, the six coach provider endpoints (including `localhost:11434` for local models), and the Supabase origin/WSS when configured.
- **Cross-origin isolation:** dev/preview send `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: credentialless`. This enables `SharedArrayBuffer` and threaded Stockfish where supported, without breaking CORS fetches to Lichess/chess.com/Supabase. The Capacitor WebView cannot receive these headers, so the APK uses the single-threaded WASM build.
- **PWA (`vite-plugin-pwa`):** `registerType: 'prompt'` — a new version shows `UpdateBanner` ("Later" / "Update") instead of reloading mid-game or mid-Rush. `injectRegister: null`; `main.tsx` registers the SW only on the web in production, and explicitly **unregisters** any service worker on native Android so an APK update never serves stale assets from the WebView cache. Hourly + visibility-change update checks. `vite:preloadError` reloads once if a lazy chunk disappeared in a deploy.
- **Workbox precache:** `**/*.{js,css,html,svg,png,webp,woff2,wasm,mp3}` plus `data/openings.json` and `data/puzzles/index.json`; `maximumFileSizeToCacheInBytes: 8 MiB`. Excludes `og.png`, non-default piece sets, non-default sound sets and Cyrillic/Vietnamese font subsets (loaded on demand). Measured on `main`: **355 precached entries / 10,675 KiB (~10.4 MiB)**.
- **`sw-warm.js`:** Workbox downloads precache files one at a time, which kept first install "installing" for about a minute. A generated install script fetches hashed files 8 at a time into the HTTP cache so install completes in seconds; Workbox still owns what is cached and when activation happens.
- **Runtime caching:** `CacheFirst` for `/data/**/*.json` and `/opening-packs/**/*.json` (`chess-data`, 400 entries, 30 days), and for piece sets / sounds / `.woff2` (`chess-assets`, 300 entries). Puzzle buckets (~0.5 MB each) are kept instead of refetched on every open.
- **Asset splitting:** the default `staunty` piece set is inlined in CSS; the other 8 sets emit into `assets/pieces-<set>/` with stable names so the SW can skip them.

### 4.4 Resulting `dist/` (measured on `main` after `npm run build`)

**38 MB total** (built from 32 MB of `public/` + 6.2 MB of compiled assets):

| Path | Size | Contents |
|---|---:|---|
| `dist/data/` | 17 MB | 15 MB puzzle buckets (26 × 4,000), 800 KB chessreps, 600 KB openings, 440 KB traps, 212 KB coverage, 52 KB catalog, 40 KB middlegame puzzles, 28 KB endgame puzzles |
| `dist/opening-packs/` | 7.0 MB | 52 downloadable opening courses (52 JSON files) |
| `dist/assets/` | 6.2 MB | Main JS 736 KB, CSS 120 KB, route chunks (Review 68 KB, Openings 40 KB, AnnotatedBoard 44 KB, content overlays 72 KB, language chunks 52–64 KB each), 9 piece-set dirs ~100–132 KB each, fonts |
| `dist/stockfish/` | 3.5 MB | 1.8 MB + 1.7 MB WASM and their JS loaders (threaded + single-threaded) |
| `dist/fairy/` | 2.2 MB | `fairy-stockfish.js/.wasm` and `ffish.js/.wasm` |
| `dist/sounds/` | 1.7 MB | 5 sets × 13 MP3s = 65 files |
| `dist/engines/` | 900 KB | `reckless.wasm` |
| root files | ~300 KB | `index.html` (with CSP), `sw.js`, `sw-warm.js`, `workbox-*.js`, `manifest.webmanifest`, icons, `og.png`, `sitemap.xml`, domain verification txt |

Verifications run on `main` in this environment:
- `npm run build` → **BUILD SUCCESSFUL** in 2m 7s, 355 precache entries.
- `npx vitest run --hookTimeout=60000 --maxWorkers=2` → **102 test files, 768 tests passed** (the default 10 s hook timeout caused 5 Fairy-Stockfish WASM init files to time out on this slow phone; with a 60 s hook timeout all pass — environment speed, not a product failure).
- 12 Playwright spec files with 81 `test(` calls exist (`e2e/`); CI runs them, but they were **not** run in this session.

---

## 5. Design system

Defined in `DESIGN.md`, its **Addendum: the enforced system**, and implemented through CSS variables in `src/styles.css` (1,070 lines, exposed to Tailwind via `@theme inline`) and the components in `src/ui/kit/`.

### 5.1 Colour

Dark is default; `[data-theme='light']` redefines neutrals with the same hierarchy; `[data-contrast='high']` raises the accent and muted text to WCAG AA.

| Role | Dark | Light | Use |
|---|---|---|---|
| `--bg` / `--bg-rail` | `#302e2b` / `#262421` | `#f1f0ee` / `#ffffff` | page / rail & bottom bar |
| `--panel` / `--panel-2` | `#262522` / `#21201d` | `#ffffff` / `#f7f6f4` | panels, wells, inputs |
| `--raise` / `--raise-2` | `#3c3a37` / `#4b4847` | `#e8e6e3` / `#dcdad6` | buttons, hover, active rows |
| `--line` / `--line-strong` | `#3f3d3a` / `#7d7973` | `#e0ddd9` / `#858179` | 1 px dividers / ≥3:1 field & switch borders |
| `--text` / `-2` / `-3` | `#f1f0ef` / `#c3c2c1` / `#989795` | `#22201d` / `#4c4a47` / `#6f6c68` | primary / secondary / muted |
| `--accent` | `#81b64c` | same | the one action colour (primary button, selected option, current move) |
| `--danger` | `#e35d4b` | same | low clock, wrong move, losses |
| `--win-text` / `--loss-text` | `#9fd46a` / `#f08a7c` | `#3d6b1f` / `#a8321f` | result labels on tinted backgrounds |
| `--success-strong` / `--danger-strong` | `#4e8228` / `#c8432f` | same | white-text toast/confirm fills |
| `--warn` | `#f2b43c` | same | provisional ratings, pending items |
| `--side-white` / `--side-black` / `--side-draw` | `#f1f1f1` / `#403d39` / `#8a8885` | same | eval-bar halves, draw segment |

Board square colours come from `data-board` on `<html>` (`green`, `brown`, `blue`, `gray`, `purple`) setting `--sq-light` / `--sq-dark` via conic gradients on `.cg-board`. TypeScript reads them from CSS, not hardcoded copies. Move-quality colours (`--q-brilliant` … `--q-blunder`) are semantic and always paired with a glyph/label.

### 5.2 Typography, space, shape, elevation, motion

- **Fonts:** Geist Variable UI, Geist Mono for clocks/evaluations. 8 `rem` size roles: `xs` 12, `sm` 13, `ui` 14, `base` 15, `lg` 18, `xl` 22, `2xl` 28, `display` 44. Weights 800 (h1/display), 700 (controls/h2), 600 (list titles), 400 (body). Numbers use `.tabular`; headings `text-wrap: balance`.
- **Space:** 4 px grid — 4, 8, 12, 16, 20, 24, 32, 48; `gap-2`/`p-3`/`p-4` inside, `gap-3`/`gap-5` between sections. Reading text capped at 68ch.
- **Layout:** desktop ≥ 1024 px → 168 px rail, board fills viewport height (`--bs`), 380 px side panel (420 px ≥1536 px) scrolling independently. Mobile → edge-to-edge board, panel below, fixed bottom bar, safe-area padding and `scroll-padding-bottom`.
- **Shape:** `--radius` 6 px (fields, chips, badges, avatars), `--radius-lg` 10 px (panels, cards, buttons), 12 px large buttons/sheets. No ad-hoc radii in feature code.
- **Elevation:** flat panels separated by tone + 1 px `--line`; button lip `0 3–4px 0` darker, pressing sinks 2 px; sheets/dialogs over 50% black backdrop with `0 12px 32px rgb(0 0 0 / .35)`; z tokens `--z-sticky` 10, `--z-nav` 20, `--z-overlay` 40, `--z-toast` 50.
- **Motion:** 150–250 ms; pieces animate 180 ms (chessground), eval bar 250 ms, button press 140 ms, sheet in 220 ms / out 150 ms; transform/opacity only; `@starting-style` for `.enter`/`.pop`; no animation for keyboard-initiated actions; `prefers-reduced-motion` removes movement and keeps 150 ms fades through one live `usePrefersReducedMotion()` hook.
- **Touch & accessibility:** every interactive control ≥ 44×44 px (40 overrides removed in the design audit), `.btn` min-height 44 px, `.btn-icon` 44×44, `.field` min-height 44 px (16 px text on mobile to avoid iOS zoom), `aria-label` on icon-only buttons, `title` tooltips, focus-visible 2 px accent outline, toasts rendered in the browser top layer so they remain visible above open dialogs, native `<dialog>` `showModal()` for focus trap/Esc/backdrop.

### 5.3 Shared kit (`src/ui/kit/`)

`PageHeader`, `Panel`, `SectionTitle`, `LinkCard`, `LinkRow`, `RowChevron`, `Segmented`, `Toggle`, `Sheet`, `ConfirmSheet`, `ProgressBar`, `EmptyState`, `ErrorNotice` (with Retry), `ShowMore`, `Skeleton` family, `Toaster` / `toast` / `closeTopOverlay`, `useNow`, `useUrlState`, and one inset-panel utility.

---

## 6. Feature-by-feature description

### 6.1 Board layer (`src/board/`)

- **`Board.tsx`** wraps `@lichess-org/chessground` with promotion picker, quality badge overlay, highlights, premoves (multiple premoves queued while the bot thinks), typed-move input on desktop (behind a "Type a move" button on mobile) and L-shaped bent knight arrows.
- **`AnnotatedBoard.tsx`** adds the user-drawn marking layer (arrows/square highlights) shared by every board, cleared when the position changes.
- **`VariantBoard.tsx`** draws arbitrary board sizes (4×5 up to Capablanca 10×8), sharing `geometry.ts`, `useBoardPrefs()`, promotion order, auto-queen, premoves, marks and `OutcomeMarks`.
- **`BoardLayout.tsx`** provides player bars around the board, eval bar left on desktop (horizontal strip on mobile), side panel right/below; reused by the board skeleton.
- **`PlayerBar.tsx`** shows captured pieces, material difference, clock (running: raised with 2 px accent outline; under 20 s: danger red; stopped: muted), and the bot's speech bubble beside the name (a departure from strict overlay rules, also announced via live region).
- **`MoveList.tsx`** is a one-line strip on phones, numbered two-column list elsewhere (≥32 px rows). **`EvalBar.tsx`** exports `EvalBar`, `EvalStrip`, `EvalChip`.
- **`GameAnnouncer.tsx` / `speech.ts`**, **`premoves.ts`**, **`brushes.ts`**, **`geometry.ts`**, **`shapes.ts`**, **`useBoardKeys.ts`**, **`useBoardPrefs.ts`**, **`QualityIcon.tsx`**, **`PieceIcon.tsx`**, **`OutcomeMarks.tsx`**.

### 6.2 Engines (`src/engine/`) and bots

| Engine | Binary | Role |
|---|---|---|
| Stockfish 19 lite WASM | `public/stockfish/stockfish-19-lite{,-single}.wasm` (~1.7–1.8 MB) | Main analysis, review, stronger bots; threaded when cross-origin isolated, single-threaded otherwise |
| Reckless WASM | `public/engines/reckless.wasm` (885 KB) | Fast evals and instant feedback; one worker (`recklessWorker.ts`) with exports `rl_alloc`, `rl_set_position`, `rl_analyze`, `rl_out`; `Auto`EngineKind sends review/analysis to Stockfish and eval/game to Reckless (`choice.ts`) |
| Fairy-Stockfish + ffish WASM | `public/fairy/` (2.2 MB) | 18 variant rules and variant engine; custom variants loaded from `VARIANTS_INI` into both rules and engine so they always agree |

`UciWorker` serializes jobs, cancels stale searches, converts scores to White's POV, and fails all waiters if a worker crashes. `crowded.ts` / `material.ts` route positions with impossible standard material (e.g. nine queens, all-pawn boards) to Fairy-Stockfish because Stockfish refuses them; `stockfishTakes()` is the exact rule mirrored in the Rust native tests.

**Opponents:**
- **13 personality bots** (`bots.ts`, `standardBots.ts`, 250–~2600 Elo): Pip, Lola, Teo, Marga, Iván, Noa, Rafa, Kira, Óscar, Vera, Boris, Elena + Stockfish, with DiceBear Open Peeps portraits in 3 moods, favourite openings, playing styles (aggressive, solid, simplifier, tricky), and translated greetings/reactions (`botChat.ts`, `styles.ts`). From 1400 Elo up `UCI_Elo` limits Stockfish; below that candidates are searched at low depth and chosen with temperature softmax + randomness so they make human-looking mistakes.
- **17 challenge bots** (`bots.ts` + `challenges.ts`): Meltfish (`drain`), Growfish (`climb`), Envyfish (`punishBest`), Pityfish (`punishWorst`), Ticklefish (`punishCheck`), Drawfish, Checkfish, Greedfish (`glutton`), Oopsfish (`clumsy`), Dicefish (`top3`), Coinfish (`halving`), Yoyofish (`captureSwing`), Copyfish (`mirror`), Oddsfish (`noQueen`), Mirrorfish (`symmetry`), Panicfish, Grudgefish — dynamic Elo rules are a pure reducer over plies, so takebacks and resumed games preserve state.
- **League** (`league/`): generated rivals matched to a separate Glicko rating, with names, faces, favourite openings and styles; explicitly bots, never pretending to be online humans.
- **Clone bots** (`clone/`): built from a chess.com/Lichess player's public games — opening book keyed by EPD→UCI frequencies plus phase error counts; can even clone your own games from a year ago.
- **Five optional in-game assists** (`AssistToggles.tsx`, `useAssist.ts`): eval bar, threat arrows, suggestion arrows, live move feedback, engine lines; can be toggled before or during a game, with a per-position cache so assists never slow the bot.

**Shared game screen:** bot, league, challenge, variant and 2-player games all use `BoardLayout`, player bars, `game/` shared panel and hooks (`useGameEnd`, `useBotTurn`, `useLiveGameAutosave`, `useBotChat`, `useLeagueGame`), clocks with increments, promotion dialog, undo, resign, premoves, sounds/haptics, and game-over dialog with Review / Rematch.

### 6.3 Game review (`src/features/review/`)

A full-game Stockfish pass (or Fairy-Stockfish for variants) at configurable depth (default 14), resumable via `partial.ts` (saves every 8 positions, up to 3 retries with 300 ms backoff). Each position's eval becomes win probability:

```
win% = 50 + 50 * (2 / (1 + e^(-0.00368208 * cp)) - 1)
```

Ten move grades (`chess/quality.ts`, `classify.ts`): **brilliant, great, best, excellent, good, book, inaccuracy, mistake, miss, blunder**, with thresholds on win% lost (<0.5 best, <2 excellent, <5 good, <10 inaccuracy, <20 mistake, ≥20 blunder) plus special detection for book, forced, brilliant (sacrifice that keeps advantage), great (only move keeping advantage), and miss (opponent erred, you didn't punish). Accuracy uses Lichess's per-move and volatility-weighted game formula.

Also: **why** a move was bad (fork, pin, trapped piece, back-rank mate — `explain.ts`, `rules.ts`), best-move and allowed-reply arrows, seekable win% `EvalGraph` with key-move dots and crosshair tooltip, move-by-move engine lines (`EngineLines.tsx`), **retry your mistakes**, stored review in `GameRow.review` (depth, accuracy, moves, curve, lines), PGN export (`pgnExport.ts`), **vertical video export** (`video/VideoExport.tsx`, where the browser supports recording), a speaking **coach** commentator (`coach/`), handoff to/from the analysis board, and a review's opening name linking to the explorer at that position. Variant reviews use the same screen with `variant` rows replayed from UCI moves and `startFen`.

### 6.4 Puzzles (`src/features/puzzles/`)

- **104,000 Lichess puzzles** (CC0), generated by `scripts/build-puzzles.mjs` from ~300 MB of zstd CSV: only puzzles with popularity ≥ 85 and ≥ 300 plays, 4,000 per 100-Elo bucket from 400 to 2900 → **26 buckets × 4,000**, ~525 KB each, 15 MB total, loaded on demand with the current band + neighbours cached.
- **47 themes**, **Glicko-2** rating (`glicko.ts`), rated mode, **daily puzzle**, **Puzzle Sprint** (3 min, 5 min, survival), **Puzzle Streak** (no clock, escalating, one miss ends it), **mistake puzzles** mined from your own reviewed games and rescheduled after **1, 3, 7, 14 and 30 days** (`mistakes.ts`, `mistakeSchedule.ts`), plus a theme-focused weekly plan from the weak-spots profile.

### 6.5 Openings, courses, traps and curriculum (`src/features/openings/`, `traps/`, `curriculum/`, `middlegame/`)

- **Explorer:** 3,865 named openings from lichess-org/chess-openings (CC0, `public/data/openings.json`, 600 KB), keyed by EPD → `[eco, name, pgnMoves]`. Optional Lichess token enables the public Lichess/masters explorer (`explorerApi.ts`) with 429 back-off and in-memory transposition cache.
- **Repertoire trainer:** SM-2 spaced repetition (`repertoire.ts` in `db/`) with ease/interval/due/reps per EPD+UCI; due count feeds Home.
- **52 downloadable opening courses** (`public/opening-packs/`, 7.0 MB total, catalog in `opening-catalog.json` with 6,219 positions and per-pack stats: chapters, positions, branches, lines, moves, trainable, transpositions, response/practical coverage, traps) + guided `OpeningLesson` with practice/play-against-bot and a `RETRY_AFTER = 3` miss-retry rule. Course data also comes from `chessreps.json` (59 public course descriptions/lines) and `opening-coverage.json` (1,200 positions, 3,274 most-played continuations from the Lichess masters explorer).
- **332 traps** (`public/data/traps.json`, 440 KB, from ochess.app public storage): name, ECO, opening/slug, level, side, result, material delta, PGN, critical ply/move/annotation, refutation, explanation, patterns, popularity. Linked from the Openings → Traps tab, from matching courses, and from the curriculum.
- **120 middlegame puzzles** (`middlegame-puzzles.json`, 34 KB) bundled 8 per opening family across 15 families, played as lesson lines.
- **84 endgame practice puzzles** (`endgame-puzzles.json`, 22 KB), 12 per theme across 7 themes (`endgame`, rook, pawn, bishop, knight, queen, queen+rook).
- **Learn path / curriculum (`curriculum.ts`):** coherent tracks — guided lesson → clean recall practice → traps of that opening → middlegame puzzles starting from it — with interleaving, retrieval practice, small units and worked guidance before recall; ordered simplest-first, foundations first.

### 6.6 Lessons, endgames and analysis

- **16 interactive lessons** (`lessonData.ts`, 4 categories: basics, checkmates, tactics, endgames) with puzzle/practice steps, Spanish + English text translated into 5 more languages via `i18n/content/*.json`.
- **26 endgame techniques** (`endgamesData.ts`, 3,001 lines): queen checkmate, opposition, rule of the square, Lucena, Philidor, etc., each with a guided lesson and **3 practice levels**.
- **Analysis (`analysis/`):** live Stockfish (up to 3 PV lines), Reckless engine selector, move-by-move ratings, board editor accepting arbitrary material (any number of pawns or nine queens a side), FEN/PGN import/export, Lichess tablebase panel (`tablebase.ts`), and "Review this line" handoff.

### 6.7 Variants (`src/features/variants/`)

**18 variants** in four families (`catalog.ts`, ids in source order):
- *Mini (`mini`):* `gardner` (Gardner 5×5 / microchess), `losalamos` (6×6), `microchess` (4×5, custom `variants.ini`), `petty` (5×6, custom `variants.ini`)
- *Special pieces (`pieces`):* `capablanca` (10×8 with chancellor + archbishop), `amazon`, `almost` (queen/rook swapped), `knightmate` (royal knight instead of king)
- *Uneven armies (`armies`):* `horde`, `maharajah`, `peasant`, `weak`, `brigade`
- *Other ways to win (`rules`):* `kingofthehill`, `threecheck`, `atomic`, `antichess`, `racingkings`

Fairy-Stockfish supplies both rules (`ffish.wasm`) and engine strength; `VariantBoard` draws non-8×8 boards; variant games get the same bots by Elo, assists, clocks, autosave and full Fairy-Stockfish review (no video export or standard analysis-board handoff, by design).

### 6.8 Progress, profile, import, coach and settings

- **Goals (`goals/`):** three small daily goals (puzzles, mistake puzzles, a bot game), day streak and badges, computed offline from history.
- **Weak spots (`weaknesses/`):** mistake profile by phase, tactical theme and opening, radar chart, last 30 days vs previous 30, trend over time, and a week of targeted puzzles / recommended lessons.
- **Profile (`profile/`):** per-speed, per-bot and per-opening tables, win/draw/loss segmented bars, accuracy averages, `RatingChart` with keyboard-reachable values and a visually hidden table, accounts panel, backup, sync, Goals, and Settings/About.
- **Import (`import/`):** chess.com or Lichess by username (public APIs, monthly archive links only), PGN paste or file, variant-tagged PGNs using the variant's rules, and Android Share-intent intake (`shared.ts`).
- **Accounts (`accounts/`):** public ratings (rapid/classical/blitz/bullet/puzzle) and recent games from chess.com/Lichess.
- **Coach (`coach/`):** speaking commentator / chat explaining moves with position facts, engine line, review summary and focus; 5 explanation styles (beginner, concise, detailed, deep, socratic); 7 OpenAI-compatible providers (keyless free Pollinations default, Gemini, Groq, OpenRouter, OpenAI, local Ollama `localhost:11434`, custom proxy). The API key lives in `sessionStorage` only — never in settings, backups or sync.
- **Settings (`SettingsPage.tsx`, `settings.ts`):** language (8), theme (system/dark/light), 5 board colours, 9 piece sets, 5 sound sets, sound/haptics/coords/destinations/animation/high-contrast/auto-queen, review depth 10–20, Lichess token (show/clear, never logged), practice size 10/20, auto-next, guide, engine choice (Auto/Stockfish/Reckless), backup, About (`Hanbit <version> · <commit>`), source link.

### 6.9 Internationalisation

`src/i18n/` holds 8 full UI locales — **Spanish (default), English (fallback), French, Italian, Chinese, Japanese, Polish, Turkish** — each with 975 strings across 33 namespaces (`nav`, `common`, `home`, `play`, `bots`, `review`, `puzzles`, `themes`, `openings`, `lessons`, `analysis`, `games`, `import`, `profile`, `settings`, `training`, `clone`, `league`, `variants`, `goals`, `openingLib`, `accounts`, `endgames`, `learn`, `progress`, `radar`, `coach`, `openingLesson`, `traps`, `curriculum`, `middlegame`, `board`, `engine`). Spanish and English ship in the main bundle; the other 6 are lazy-loaded chunks (52–64 KB each). Polish gets custom plural rules (`polishPlurals.ts`). Lessons, bot dialogue, openings and endgame texts have `i18n/content/*.json` overlays for 5 languages, so in Turkish those content strings fall back to English while the interface is Turkish. `i18nReady` resolves before first render to avoid a flash of English.

---

## 7. Data assets and added datasets

All files under `public/` (32 MB on `main`), with sources and exact counts:

| File / directory | Size | Count | Source / licence |
|---|---:|---:|---|
| `data/puzzles/` | 15 MB | 26 buckets × 4,000 = **104,000** puzzles + `index.json` | Lichess puzzle database, CC0 (`scripts/build-puzzles.mjs`, streams pzstd) |
| `opening-packs/` | 7.0 MB | **52** courses, 6,219 positions | Chessreps.com public course pages + catalog (`build-chessreps.mjs`, `sveltekit-data.mjs`) |
| `data/openings.json` | 600 KB | **3,865** named openings | lichess-org/chess-openings, CC0 (`build-openings.mjs`) |
| `data/chessreps.json` | 800 KB | **59** courses | chessreps.com SvelteKit data |
| `data/traps.json` | 440 KB | **332** traps | ochess.app public storage bucket (`build-traps.mjs`) |
| `data/opening-coverage.json` | 212 KB | **1,200** positions / **3,274** continuations | Lichess masters explorer (`build-opening-coverage.mjs`) |
| `data/opening-catalog.json` | 52 KB | **52** pack entries with stats & SHA-256 | generated catalog |
| `data/middlegame-puzzles.json` | 34 KB | **120** puzzles (15 families × 8) | Lichess puzzle DB, CC0 (`build-middlegame.mjs`) |
| `data/endgame-puzzles.json` | 22 KB | **84** puzzles (7 themes × 12) | Lichess puzzle DB, CC0 (`build-endgame-puzzles.mjs`) |
| `stockfish/` | 3.5 MB | 2 WASM + 2 JS loaders | `stockfish` npm package, copied on postinstall/prebuild |
| `fairy/` | 2.2 MB | 4 files (`fairy-stockfish`, `ffish`) | pinned Emscripten build verified by `fairy-engine.yml` |
| `engines/reckless.wasm` | 885 KB | 1 | compiled Rust Reckless WASM |
| `sounds/` | 1.7 MB | 5 sets × 13 MP3 = 65 | `wood` from pychess (GPL-3.0, ffmpeg normalised); 4 Lichess sets by Enigmahack (AGPL-3.0+) |
| icons / OG / sitemap | ~310 KB | 192/512/maskable PNG, SVG, `og.png`, `sitemap.xml`, domain verification | generated / static |

`src/assets/pieces/` holds 9 piece sets × 12 SVGs = 108 SVGs from lichess-org/lila, with licences in `README.md` (most CC BY-NC-SA 4.0, chessnut Apache 2.0, cburnett GPL). `src/assets/bots/` holds 72 SVG portraits (12 named bots + 12 league rivals × 3 moods) + 3 WebP Stockfish photos (NOAA public domain), generated by `scripts/build-avatars.mjs` with DiceBear Open Peeps (CC0 1.0).

`src/features/audit/positions.ts` + `audit.test.ts` structurally audit every FEN and line in the lesson, endgame, middlegame and trap datasets (invalid FEN, missing/duplicate kings, capturable king, pawn on back rank, illegal move).

---

## 8. Storage, sync and backup

### 8.1 Dexie schema (`src/db/db.ts`, database `open-chess`, versions 1–4)

| Table | Indexes | Synced? | Contents |
|---|---|---|---|
| `games` | `id, updatedAt, date, source, externalId, [source+botId]` | yes | PGN, white/black, Elo, result, userColor, botId, timeControl, date, externalId, opening, variant/moves/startFen, `review` (depth, accuracy, moves, curve, lines) |
| `puzzleAttempts` | `id, updatedAt, date, puzzleId, mode` | yes | puzzleId, rating, solved, mode (`rated`/`rush`/`daily`/`theme`/`mistakes`), theme, date, ratingAfter |
| `repertoire` | `id, updatedAt, color, epd, due` | yes | SM-2 card: color, EPD, FEN, SAN, UCI, ease, interval, due, reps, line |
| `lessonProgress` | `id, updatedAt, lessonId` | yes | stepsDone, completed |
| `kv` | `id, updatedAt` | yes | ratings, settings snapshots, `openingReview`, `openingFavorites`, `linked-accounts`, `weeklyPlan`, `rushBest`, etc. |
| `clones` | `id, createdAt` | no (local) | clone bots: name, source, username, period, games, elo, opening book, phase errors |
| `openingPacks` | `id, version, installedAt` | no (local) | downloaded course markers; cards created from them are synced |

Every synced row carries `id`, monotonic `updatedAt` (from `src/db/stamp.ts`) and optional `deleted` tombstone. `softDelete()` replaces a row with a bare `{id, updatedAt, deleted: true}`, so deletions sync without leaking PGN or review data.

Settings live separately in `localStorage` via Zustand `persist` (`oc-settings`, schema v2), with migration and type-validating merge; device-only keys (`oc-analysis`, `oc-review-partial`, `oc-live-*`, `oc-user-*`) are cleared on sign-out with data removal.

### 8.2 Optional Supabase sync (`src/sync/`, `supabase/migrations/`)

Only active when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set; the Supabase SDK is dynamically imported. One server table `public.records` (`user_id`, `tbl`, `id`, `data jsonb`, `updated_at bigint`, `deleted bool`, `server_ts timestamptz`, `seq bigserial`) with row-level security `auth.uid() = user_id`. Three migrations evolve the trigger: server-side last-write-wins on `updated_at`, monotonic `seq` pull cursor with a 2-minute overlap window, and no-op re-push of equal `updated_at`. Auth: email OTP or Google OAuth. Sync runs on sign-in, online event, visibility-hidden, and every 3 minutes; `serialRunner` serialises jobs and `invalidate()` drops stale generations when cursors reset. A sign-in with local data belonging to another account asks before uploading. Known caveat documented in `README.md`: a badly skewed device clock can let a wrong change win.

### 8.3 Backup (`src/sync/backup.ts`, `sync.ts`)

`exportBackup()` emits a single JSON envelope:

```json
{ "app": "open-chess", "version": 1, "exportedAt": ..., "tables": { ... }, "clones": [...], "settings": { ... } }
```

`settings` omits `lichessToken`, and the coach key was never stored. `importBackup()` validates every row's required fields (one bad row rejects the whole file), restores in one transaction, keeps newer local rows, resurrects deleted rows, applies valid settings fields, resets the push cursor and triggers a sync. The native app's one-way importer (`native/android/.../BackupImport.kt`, `GameDatabase.importBackup`) reads this exact envelope.

---

## 9. Android wrapper (Capacitor)

| | |
|---|---|
| `capacitor.config.ts` | `appId: com.openchess.app`, `appName: Hanbit Chess`, `webDir: dist`, `backgroundColor: #302e2b`, SplashScreen `launchAutoHide: true`, 200 ms fade, no spinner, SystemBars `insetsHandling: 'css'` |
| `android/variables.gradle` | `minSdkVersion 26` (Android 8.0), `compileSdkVersion 37`, `targetSdkVersion 37`; Capacitor 9.2 / androidx Activity 1.13 |
| `android/app/build.gradle` | `namespace`/`applicationId com.openchess.app`, `versionName` & `versionCode` derived from `../package.json`, `minifyEnabled false` (R8 off), release signing from `android/keystore.properties` or `OC_KEYSTORE_*` env vars |
| Capacitor plugins used | App (hardware back), Filesystem, Haptics, Share (send/receive PGN), SplashScreen, StatusBar |
| Service worker on Android | Explicitly unregistered in `main.tsx`: APK assets are bundled, and a SW in the WebView would serve stale files after an update |
| Production debug APK on device | `/sdcard/Download/OpenCode/Hanbit-Chess-0.16.0-debug.apk`, **19,615,064 bytes (~18.7 MiB)**, 1,062 files inside (250 `.js`, 201 `.png`, 188 `.xml`, 170 `.svg`, 88 `.json`, 65 `.mp3`, 11 `.woff2`, 5 `.wasm`) |

Note that the web app's UI design language is *web* (CSS variables, Tailwind, CSS conic-gradient board, native `<dialog>`), not Material Design 3; the separate native rebuild in `native/` is Compose + Rust with no WebView.

---

## 10. CI/CD and release automation (`.github/workflows/`)

| Workflow | Trigger | What it does |
|---|---|---|
| `ci.yml` | PRs and pushes to `main` | `npm ci` → `oxlint`, `vitest`, `npm run build` (job `check`); Playwright Chromium + `npm run e2e` (job `e2e`, uploads `test-results` on failure). PR runs cancel superseded runs. |
| `pages.yml` | Push to `main`, manual | Lint, unit tests, Playwright, `npm run build`, `npm run e2e` against the same `dist/`, then deploy `dist/` to GitHub Pages. Never cancels a deploy in progress. |
| `pr-title.yml` | PR opened/edited/reopened/synchronize | `amannn/action-semantic-pull-request`: Conventional Commits title (because squash merges become the commit `release-please` reads). |
| `release-please.yml` | Push to `main` | Keeps a release PR with next version + `CHANGELOG.md`, then chains `android-release.yml` when a release is created. |
| `android-release.yml` | Called by release-please or manual with tag | Verifies signing secrets and `package.json` version matches tag, `npm ci`, `npm test`, `npm run android`, `./gradlew assembleRelease`, attaches signed APK to the GitHub release. |
| `fairy-engine.yml` | PRs touching `engines/fairy-stockfish/**` or `public/fairy/**` | Rebuilds Fairy-Stockfish + ffish in `emscripten/emsdk:3.1.74`, checks SHA-256 of committed WASM/JS matches. |
| `native-android.yml` | Manual / `native/**` | Separate native rebuild (Rust workspace, `libhanbit_ffi.so`, native arm64 Stockfish + Reckless + Fairy-Stockfish, Compose APK). Not part of the web build. |

`release-please-config.json` + `.release-please-manifest.json` drive versioning; `CHANGELOG.md` has releases from `0.5.0` through `0.16.0`.

---

## 11. Testing and verification

| Layer | Count | Status |
|---|---:|---|
| Vitest unit tests | **102 files, 768 tests** | **All passed locally on `main`** with `--hookTimeout=60000 --maxWorkers=2` (2m 02s). Default 10 s hook timeout hit 5 Fairy-Stockfish WASM init timeouts on this phone; with 60 s they pass. |
| Playwright E2E | **12 spec files, 81 `test(` calls** | Specs cover smoke, hubs, setup, game, review, editors, endgames, variants, trainers, accounts, coach, toasts. CI runs them; **not run in this session**. |
| Data audit | `src/features/audit/` | Static FEN/line integrity checks across lesson and puzzle datasets, included in the unit suite. |
| Type check / lint | `tsc -b`, `oxlint` | Green in `npm run build` / CI. |
| Production build | `npm run build` | **Green** on `main`: 38 MB `dist/`, 355 precache entries (10.4 MiB). |

`docs/ecosystem-matrix.md` is the architecture work-order graph: 30+ surfaces, stores (`games`, `puzzleAttempts`, `repertoire`, `lessonProgress`, `clones`, `openingPacks`, `kv`), engines, connections, and an edge table marking each cross-feature link `exists`, `broken`, `missing` or `no link (reason)`, plus a resume state. `docs/built-with-agents.md` documents the development method (short branches, agent worktrees, lint/test/e2e, code review, CI, Conventional Commits, squash merge to `main`, release-please).

---

## 12. Size summary

Measured on `main` at `0bba441`:

| Thing | Size |
|---|---:|
| Source (`src/` TS/TSX/CSS) | 42,169 lines |
| Source assets (`src/assets/`) | 7.0 MB (108 piece SVGs, 75 bot portrait files) |
| `public/` (all static data + engines + sounds) | 32 MB |
| `dist/` (complete built web app) | **38 MB** |
| PWA precache (first offline install) | **10,675 KiB ≈ 10.4 MiB**, 355 entries |
| Largest lazy JS chunk | 736 KB (`index-*.js`) |
| Built CSS | 120 KB |
| Production Capacitor debug APK on device | **19.6 MB** (compressed `dist/` + native shell) |
| Whole git worktree excluding `.git` | ~51 MB for the web app + `android/` (1.3 MB), `native/` (~946 MB including engine build outputs and tool caches), `docs/` (9 MB) |

---

## 13. Deliberate limits and known debt

1. **No online play between people** — explicit product scope; only bots, league bots, clones, challenges and local 2-player.
2. **Network is enrichment, not a requirement** — explorer stats need an optional Lichess token; tablebase, account import and the coach need a connection; the coach's default keyless provider is a third-party service, while local Ollama needs a local server.
3. **Server-side last-write-wins relies on device clock** — documented in `README.md`; a badly skewed clock can let the wrong change win in Supabase sync.
4. **Turkish content fallback** — the Turkish UI is complete, but lesson/bot/opening/endgame content falls back to English.
5. **Stockfish material rule** — standard Stockfish only accepts reachable material; crowded custom boards are routed to Fairy-Stockfish.
6. **Cross-origin isolation unavailable in the WebView** — threaded Stockfish only on isolated web origins; APK uses the single-threaded build.
7. **Video export & tablebase** — video export requires browser MediaRecorder support; variant reviews deliberately omit video export and the standard analysis-board handoff.
8. **Ecosystem graph gaps** — `docs/ecosystem-matrix.md` still lists `missing` edges (e.g. Import → toast with link, endgame lesson → tablebase, lesson → trainer, bot picker → Reckless presets, opening hub → drill vs bot from here). Those are the remaining web-app work items, not bugs in what exists.
9. **The `native/` rebuild is a separate app** (`app.hanbit.chess.debug`, version `0.17.0-native`) and does **not** yet have full parity with everything described here; see `native/docs/parity-checklist.md` for its status.

---

## 14. Quick file index

| Want to understand… | Start at |
|---|---|
| All routes and navigation placement | `src/ui/routes.ts`, `src/ui/Layout.tsx` |
| App bootstrap, SW registration, Android back/Share | `src/main.tsx`, `src/App.tsx` |
| Design tokens and enforced rules | `src/styles.css`, `DESIGN.md` |
| Shared UI components | `src/ui/kit/index.ts`, `src/ui/kit/*.tsx` |
| Board rendering, arrows, premoves, clocks UI | `src/board/Board.tsx`, `AnnotatedBoard.tsx`, `BoardLayout.tsx`, `premoves.ts` |
| Rules, PGN, quality types, sounds | `src/chess/` |
| UCI clients and engine routing | `src/engine/uci.ts`, `engine.ts`, `reckless.ts`, `crowded.ts` |
| Bots, challenges, assists, shared game screen | `src/features/play/` |
| Review grading, accuracy, explanations | `src/features/review/classify.ts`, `analyze.ts`, `explain.ts` |
| Puzzles and Glicko-2 | `src/features/puzzles/` |
| Courses, SM-2, traps, curriculum | `src/features/openings/`, `traps/`, `curriculum/` |
| Variants and custom rules | `src/features/variants/catalog.ts`, `fairyEngine.ts` |
| Dexie schema and backup/sync | `src/db/db.ts`, `src/sync/backup.ts`, `src/sync/sync.ts` |
| Build, CSP, PWA, precache | `vite.config.ts`, `scripts/copy-engine.mjs` |
| Android packaging | `capacitor.config.ts`, `android/app/build.gradle`, `android/variables.gradle` |
| CI and releases | `.github/workflows/`, `release-please-config.json` |
| Data provenance and generation | `scripts/build-*.mjs`, `public/data/`, `README.md` |
| Ecosystem edges and work order | `docs/ecosystem-matrix.md` |
