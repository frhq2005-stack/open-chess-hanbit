# Hanbit Chess — App Report

*Generated: 2026-12-28 (codebase audit + recent change log). This report is evidence-based from the repository at `/root/open-chess-hanbit` (branch `web/best`). It is honest about what is verified, partial, or broken.*

## 1. What the app is

Hanbit Chess is an offline-first chess learning/play web app (Vite + React + TypeScript) packaged as an Android app via Capacitor. The product direction in this repo is "Hanbit Chess" / Ochess-inspired learning UX: compact lesson screens, guided Learn/Practice flows, openings/traps/endgames/puzzles, bot play, analysis, review, and local progress.

- **App version (package.json):** `0.16.1`
- **Repo:** `frhq2005-stack/open-chess-hanbit` (branch `web/best`)
- **Platform:** Web/PWA + Capacitor Android APK (debug APKs built via `scripts/make-apk.sh`)
- **Working model:** local-first (IndexedDB/Dexie + local assets), optional sync/engine features exist in code.

## 2. Tech stack / architecture

- **UI:** React 19, React Router 7, Tailwind CSS 4 (`src/styles.css`), Phosphor icons.
- **Chess:** `chess.js` for rules/move validation, `@lichess-org/chessground` for board UI, local Stockfish asset (`public/stockfish/`).
- **State/data:** Zustand (`src/settings.ts`), Dexie/IndexedDB (`src/db/*`), local JSON/pack assets under `public/`.
- **i18n:** `i18next` (`src/i18n/en.json`, `src/i18n/es.json`).
- **Build:** Vite (`npm run build`), TypeScript project build (`npx tsc -b --noEmit`).
- **Android:** Capacitor (`android/`, `capacitor.config.ts`), APK script (`scripts/make-apk.sh`).
- **Testing present:** Vitest tests exist (e.g. `src/board/arrowPath.test.ts`, `src/engine/throttle.test.ts`, `src/features/traps/trapCourse.test.ts`, etc.). Not all tests were run in every change.

### Key directories

- `src/features/` — feature screens: `home`, `play`, `openings`, `traps`, `endgames`, `lessons`, `puzzles`, `analysis`, `review`, `profile`, `curriculum`, `league`, `variants`, etc.
- `src/board/` — shared board, shapes, highlights, promotion, eval bar.
- `src/chess/` — game logic/hooks, openings helpers, sounds.
- `src/ui/` — app shell/layout, routes, shared UI kit, lesson layout.
- `src/db/` — Dexie schema and game/progress storage.
- `public/data/` — bundled data (traps, opening catalog, puzzles, chessreps/openings metadata).
- `public/opening-packs/` — opening course pack JSON files.
- `docs/agent/` — autopilot/progress/handoff/content reports.

## 3. Information architecture / routes

Routes are defined in `src/ui/routes.ts`.

### Main mobile tabs (current)
- **Today** → `/` (Home)
- **Learn** → `/lessons`
- **Play** → `/play`
- **Review** → `/games`
- **Me** → `/profile`

No “More” tab/sheet is shown when there are no extra mobile items (by current nav logic).

### Other reachable routes (still active; old links kept)
- Play: `/play/local`, `/play/bot/:botId`, `/league`, `/variants`, `/variants/:id`, `/variants/:id/play`, `/analysis`, `/clones`
- Learn: `/openings`, `/openings/trainer/:color`, `/openings/lesson/:packId`, `/endgames`, `/endgames/:id`, `/traps`, `/traps/:trapId`, `/lessons/:id`, `/curriculum`, `/middlegame/:puzzleId`
- Progress/Review: `/puzzles`, `/puzzles/rated`, `/puzzles/daily`, `/puzzles/rush/:mode`, `/puzzles/mistakes`, `/training`, `/goals`, `/games`, `/review/:id`, `/import`
- Me/Settings: `/profile`, `/settings`
- Fallback: `*` → NotFound

### IA note (known usability risk)
The 5-tab mobile nav intentionally removed “More”, but many important screens (Settings, Openings, Endgames, Traps, Puzzles, Analysis, Import, Curriculum, Variants, League) are not tabs. A mitigation was added: the **Me/Profile** page now contains a “More” links section to these screens. This makes them reachable, but discoverability is still weaker than a dedicated Learn/Play hub IA.

## 4. Features (by area)

### Home / Today
- Home hub (`src/features/home/Home.tsx`) with entry cards/links (play, training, etc.).
- Prior crash was fixed historically (see “Changes made”).

### Play
- Bot play (`/play/bot/:botId`), local two-player (`/play/local`), league (`/league`), variants (`/variants`), analysis (`/analysis`), clones (`/clones`).
- Board supports premoves/queue, promotion, eval bar, quality badges, outcome marks.

### Learn
- **Lessons:** `src/features/lessons/*` (static lesson data in `lessonData.ts`, 16 lessons; content replay validated by script).
- **Openings:** `src/features/openings/*`
  - Openings hub/explorer/library (`Openings.tsx`, `OpeningLibrary.tsx`).
  - Pack-based lesson player (`OpeningLesson.tsx`) with Learn/Practice modes.
  - Pack catalog loader (`packCatalog.ts`) validates file size + SHA-256 and format/version.
  - Repertoire/trainer components exist (`OpeningTrainer.tsx`, `repertoire.ts`).
- **Traps:** `src/features/traps/*` (list + lesson player; data from `public/data/traps.json`).
- **Endgames:** `src/features/endgames/*` (list and player; supports Learn/Practice and existing puzzle/practice engine logic).
- **Curriculum/Middlegame:** curriculum pages and middlegame puzzles.

### Puzzles / Progress / Review
- Puzzles hub/rated/daily/rush/mistakes.
- Training/goals.
- Game history/import/review.

### Profile / Settings
- Profile stats, rating blocks/history, backup/sync controls.
- Settings include theme, board theme, piece set, sound, coords, animation, high-contrast, assist options, Lichess token, etc. (`src/settings.ts`, `src/features/profile/SettingsPage.tsx`).

## 5. Data/content inventory (repo evidence)

- `public/opening-packs/`: **55** JSON pack files.
- `public/data/opening-catalog.json`: **52** catalog entries (catalog-driven opening courses). The 3 extra pack files not in catalog are present but not catalog-loaded.
- `public/data/traps.json`: **332** traps (per content report).
- `public/data/opening-coverage.json`: present.
- `public/data/openings.json`, `public/data/chessreps.json`: present.
- `public/data/endgame-puzzles.json`, `public/data/middlegame-puzzles.json`: present.
- `public/data/puzzles/`: puzzle data directory.
- Lessons: **16** lessons (`src/features/lessons/lessonData.ts`).

### Content validation (automated)
- Script: `scripts/content-report.mjs` (Node + `chess.js`)
- Report: `docs/agent/CONTENT-REPORT.md`
- Latest result: **0 errors / 14919 checks** (332 traps OK, 55 opening packs OK, 26 endgames OK, 16 lessons OK)
- Scope: legality/replay of moves/FENs/trees where represented; not semantic quality.

## 6. Design / UI / UX

### Current visual direction (implemented baseline)
- Dark-first warm/navy palette (Hanbit/Master-inspired baseline), light palette also defined.
- Core tokens in `src/styles.css`: dark bg `#191C33`, panel `#262A48`, text `#FFFCF5`, accent/primary blue `#3560DA`, sun/accent mark `#FFC93C`, danger `#FF5A36`.
- Buttons restyled to hard-edge “workshop” feel: 2.5px border, hard 4px shadow, press-down transform.
- Panels/cards (`Panel`) have border + subtle hard shadow.
- Board frame has rounded border/shadow.

### Board customization
- Board themes: `green`, `brown`, `blue`, `gray`, `purple` (default), plus added `hanbit`, `walnut`.
- Piece sets available in settings: `staunty` (default), `fresca`, `tatiana`, `maestro`, `california`, `cardinal`, `gioco`, `chessnut`, `cburnett`.
- Draw/highlight colors (board draw tool) are high-viz: green `#00E676`, red `#FF1744`, blue `#00B0FF`, yellow `#FFEA00`.

### UX patterns
- Lesson layout (`src/ui/LessonLayout.tsx`) uses 100dvh flex column; board sized by `min(100vw - 1rem, 100dvh - 260px)`; comment panel scrolls; actions fixed.
- Learn/Practice modes for openings, traps, endgames.
- Draw tool under board: brush toggle, colors, undo/clear, filled-square highlight for taps, arrow drag for moves between squares.
- Spotlight in Learn mode dims non-lit squares and lights from/to squares.

## 7. Changes made in this session (chronological, evidence-backed)

### Audit / autopilot setup
- `9429fdd` — added `docs/agent/AUTOPILOT.md` and `AGENTS.md` pointer.

### Performance / lesson UX (earlier in session)
- `182d904` — throttled analysis UI updates (250ms) and deferred sync/persistent-storage startup; small/defensible perf change.
- `a6abac7` — compact lesson layout for openings/traps using `LessonLayout`.
- `1549d31` — endgame player migrated to Learn/Practice compact `LessonLayout`.

### Board interactions
- `8498b66` — knight-arrow L-path overlay/tests (verified).
- `20dae46` — draw tool fixes (capture/disable chessground move consumption in draw mode), undo.
- `41aee59` — basic spotlight in Learn mode (opening/trap/endgame).

### Design / IA / content
- `193270e`, `2d3d6cc`, `c4f5585`, `f85727d` — LOOK baseline: tokens, buttons, panels, board frame, fields.
- `e964654` — 5-tab mobile nav (Today/Learn/Play/Review/Me), removed More button when empty; old routes kept.
- `fd9c5e0` — added content replay validator and report (`scripts/content-report.mjs`, `docs/agent/CONTENT-REPORT.md`).
- `07f52b2` — enriched all 55 opening packs with original generated move reasons where missing (966 nodes) and added a plan card per chapter (260 chapters); surfaced plan card in opening lesson.

### Bugfixes from real-device reports
- `594ce68` — fixed opening pack integrity/checksum break (catalog hashes/sizes/versions recalculated after pack edits), draw tool improvements (touch capture overlay, left-aligned controls, high-viz colors, filled square highlight), added Me-page links to key screens.
- `9e46444` — fixed opening “format / not a valid opening course” root cause by syncing `version` inside each pack JSON with catalog version and recomputing hashes/sizes; made draw drag handling use React pointer handlers on capture overlay.
- `11aad3c` — fixed trap lesson hook-order crash (hooks after early return), fixed last-move “instantly undone” on lesson completion (show final `fenAfter`), replaced Me-page More emoji icons with consistent Phosphor icons.
- `a02b4cc` — overflow hardening for board layout and opening study detail; wrapped long SAN lines; added Hanbit/Walnut board themes; updated theme-color.

### APK/build commits
- APKs were built with `scripts/make-apk.sh` and copied/pushed at multiple points (examples: `2d87f7e`, `24696d4`, `d00da16`).

## 8. Known issues / quirks (honest)

1. **Opening lesson page layout overflow still reported (NOT fixed).**
   - User report after latest APK: “The layout overflow for the opening lessons page didn't get fixed and i think its those opening lesson pages that have buttons with long texts that are affected”.
   - Likely cause (code evidence): `.btn` has `white-space: nowrap` and fixed-ish padding (`src/styles.css`), while OpeningLesson action rows use `flex flex-wrap` with normal buttons (`src/features/openings/OpeningLesson.tsx`). Long localized labels / chapter titles can create buttons wider than the 360px viewport; wrapped rows won’t help if a single button cannot shrink/wrap.
   - Also `LessonLayout` constrains width to `min(100vw - 1rem, 100dvh - 260px)` but does not force button text wrapping.
   - Status: **open**.

2. **Openings study/detail horizontal scroll was partially addressed, but not device-reverified.**
   - OpeningLibrary detail got overflow-x hidden and SAN wrapping; user specifically still reports opening lesson pages.

3. **Opening depth is shallow in places.**
   - All 55 packs were enriched with original reasons/plan cards and validated for legality, but actual move-line depth/extension to middlegame was not completed for every opening. 3 packs are very thin (`french-defense`, `royal-english`, `sicilian-defense` have 2 nodes total in the earlier audit).

4. **No Ochess scrape/import completed.**
   - `ochess.app` was inspected (SPA, lazy chunks; no obvious public JSON export; likely Firestore/bundled data). No proprietary text/data was copied. Existing catalogue was preserved.

5. **Discoverability/IA tradeoff.**
   - 5-tab nav has no More tab; important screens are linked from Me/Profile “More” section, but this is not ideal IA.

6. **Draw drag was reported fixed by user earlier**, but no automated touch-device test exists in this environment.

7. **“Full redesign every page / icon/splash/high-contrast complete overhaul” is not complete.**
   - Only baseline token/component/overflow fixes and some theme-color/icon consistency changes were made.

8. **Content semantic quality not fully audited.**
   - Move legality checked (0 errors). Explanations added by script are original/factual but sometimes generic; not master-level human annotations.

9. **Large/noisy pack diffs.**
   - Enrichment script rewrote pack JSON compactly; functional but noisy git diffs.

## 9. Files most relevant to the reported overflow

- `src/ui/LessonLayout.tsx` — lesson page structure and width constraints.
- `src/features/openings/OpeningLesson.tsx` — opening lesson actions/chapter buttons (likely overflow source).
- `src/features/traps/TrapLesson.tsx` — trap lesson actions.
- `src/styles.css` — `.btn { white-space: nowrap; }`, layout/overflow rules.
- `src/features/openings/OpeningLibrary.tsx` — opening study/detail list.

## 10. Validation status (latest known)

- `npx tsc -b --noEmit`: passed on recent code changes.
- `npm run build`: passed on recent code changes.
- `scripts/content-report.mjs`: 0 errors / 14919 checks.
- Vitest: only targeted tests run earlier (`arrowPath`, `throttle`).
- Real Android device UX verification: not performed by this agent.

## 11. Recommended next fixes (concrete)

1. Fix opening lesson overflow by allowing lesson action buttons to wrap/shrink (`white-space: normal`, `max-width: 100%`, smaller padding on small screens), and constrain chapter-title buttons with truncation/wrapping.
2. Apply same safe rule to TrapLesson action buttons and any lesson-mode switch rows.
3. Device-check at 360x640 (and 320px width) for `/openings/lesson/:packId`, `/traps/:trapId`, opening study detail.
4. Continue real content deepening per opening from permissible sources; keep original text and chess.js/engine verification.
5. Do a full screen-by-screen design/IA pass with a consistent component system and remove redundant/hidden navigation paths.
