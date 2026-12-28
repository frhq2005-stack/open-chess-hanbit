# Hanbit Chess (open-chess-hanbit) — Full Brief

> Generated from the codebase on 2026-12-28 (branch `web/best`).  
> Repo: `https://github.com/frhq2005-stack/open-chess-hanbit`  
> App: Hanbit Chess / Open Chess web app, packaged as Android APK via Capacitor.

## 1) Product picture

Hanbit Chess is a **local-first chess training app** (PWA + Android APK) focused on playing, reviewing, and learning. It combines:
- Play (bot/league/local/variants)
- Review/analysis (engine + coach)
- Training (puzzles, lessons, openings, traps, endgames, curriculum, SRS review)
- Progress (goals, streaks, medals/proof, profile)

The “Dream Coach” blueprint (`docs/DREAM-COACH-BLUEPRINT.md`) Phase 0–5 work is implemented in the codebase (with the documented Phase 2 data-source constraint noted below).

## 2) Frontend

### Stack
- **React 19** + **TypeScript** + **Vite 8** (`vite.config.ts`)
- **React Router 7** for routing (`src/ui/routes.ts`, `src/ui/App.tsx`)
- **Tailwind CSS 4** (`src/styles.css`, `@tailwindcss/vite`)
- **Zustand** for app settings/state (`src/settings.ts`)
- **i18next/react-i18next** for UI localization (`src/i18n/`)
- **Phosphor icons** + custom `AppIcon`
- **Chessground** (`@lichess-org/chessground`) for board UI (`src/board/Board.tsx`)
- **chess.js** for rules/move legality/FEN/PGN logic
- **PWA** via `vite-plugin-pwa` (service worker / workbox)
- **Capacitor 9** Android shell (`android/`, `capacitor.config.ts`) for APK distribution

### App shell / navigation
- `src/ui/App.tsx`: route mounting.
- `src/ui/Layout.tsx`: app layout, nav.
- `src/ui/routes.ts`: single source of route definitions (path, lazy component, title, section, skeleton, nav group).
- Mobile nav groups: Play / Learn / Progress / Settings (table-driven).
- Hub tabs (`src/ui/HubTabs.tsx`) provide pinned segmented sub-navigation for Study/Review/Puzzles/Play/Profile flows.

### UI/UX conventions
- Board-centric lesson layout (`src/ui/LessonLayout.tsx`) keeps board, controls, and comments visible on small screens.
- `src/styles.css` defines design tokens (`--bg`, `--panel`, `--accent`, etc.), button/card/field styles, board themes, and `tabular-nums` utility.
- Fonts: Plus Jakarta Sans (UI) + JetBrains Mono (mono/tabular) bundled via Fontsource.

## 3) Backend / data / services (local-first)

There is **no custom application server backend** in this repo. The app is local-first and offline-capable.

### Local persistence (primary “backend”)
- **Dexie (IndexedDB)** database: `src/db/db.ts` (`open-chess`).
- Tables:
  - `games` (PGN, review, metadata, variant/moves, ownership tags)
  - `puzzleAttempts` (attempt log/rating updates)
  - `repertoire` (opening repertoire cards, SM-2 style fields)
  - `lessonProgress` (lesson completion/progress)
  - `kv` (settings/small state like puzzle rating, weekly plan)
  - `clones` (local bot clones; not synced)
  - `openingPacks` (installed pack metadata)
  - `srs` (Phase 3 FSRS scheduling state; synced)
- Sync metadata: rows carry `id`, `updatedAt`, `deleted` tombstones (`SyncRow`).

### Optional sync
- **Supabase** dependency is present (`@supabase/supabase-js`) and `src/sync/` contains sync/snapshot/backup logic.
- Backup/restore validates table rows (`src/sync/backup.ts`) and includes `srs`.

### Static content/data backend
Served as static assets from `public/`:
- `public/data/opening-catalog.json` + `public/opening-packs/*.json` (opening courses)
- `public/data/traps.json` (333 traps)
- `public/data/endgames.json` (26 endgames)
- `public/data/openings.json` / `public/data/chessreps.json` / polyglot book assets
- `public/data/books/hanbit.bin` + `manifest.json` (Polyglot opening book)
- puzzles, sounds, avatars, engine files

### Engine/services
- **Stockfish** (WASM/js worker assets) via `src/engine/` (`engine.ts`, `shared.ts`, `useAnalysis.ts`).
- Engine used for analysis, review scoring, bot assist, hints/suggestions.
- **Fairy-Stockfish** assets also present for variants (`public/engine/fairy-stockfish*`).

## 4) Core methods / algorithms

- **Move/rules validation:** chess.js (`Chess`) for legal moves, FEN/PGN, SAN/UCI handling.
- **Review/classification:** `src/features/review/classify.ts` classifies move quality (best/good/inaccuracy/mistake/blunder etc.), computes accuracy and estimates rating.
- **Eval/Win%:** engine centipawn/mate scores converted to Win% curve for EvalGraph (`src/features/review/EvalGraph.tsx`).
- **Spaced repetition (Phase 3):** `ts-fsrs` in `src/srs/scheduler.ts`; per-item SRS rows in Dexie (`srs` table); due queue/review surfaces.
- **Opening book (Phase 2):** Polyglot hash/encode/decode/parser/binary search (`src/chess/polyglot.ts`), generated `.bin` (`scripts/build-polyglot-book.mjs`), runtime loader (`src/chess/polyglotBook.ts`) merged into `bookChecker`.
- **Opening content pipeline:** local chessreps merge (`scripts/merge-chessreps.mjs`), CC0 ECO TSV enrichment (`scripts/enrich-from-eco-tsv.mjs`, data from lichess-org/chess-openings), legality/shape checks (`scripts/content-report.mjs`).
- **Draw arrows/highlights:** board arrows/shapes + user draw mode (`src/board/DrawToolbar.tsx`, board shapes handling).
- **Game import/analysis:** PGN parsing/import and review pipeline (`src/features/import/`, `src/features/review/analyze.ts`).

## 5) Feature map

### Play
- Play vs bot (`/play`, `/play/bot/:botId`) with time controls, bot styles, assist options.
- League (`/league`) rated progression against league bots.
- Local 2-player (`/play/local`).
- Variants (`/variants`, setup/play).
- Clones (`/clones`) build/play bot clones.
- Analysis board (`/analysis`).

### Learn
- Lessons hub + player (`/lessons`, `/lessons/:id`) step-by-step Learn/Practice.
- Openings (`/openings`, trainer, lesson) with catalog, ECO filters, installed packs, chapter lessons.
- Traps (`/traps`, `/traps/:trapId`) with learn/practice/refutation.
- Endgames (`/endgames`, `/endgames/:id`).
- Curriculum/path + middlegame puzzles (`/curriculum`, `/middlegame/:puzzleId`).

### Review / Progress
- Games list/import (`/games`, `/import`).
- Game review (`/review/:id`): Win% eval graph, move quality, coach, “What’s my cap?” estimate, mistake list (Why/Better/Prevent/Teach) + one-click drill.
- Puzzles (`/puzzles`): rated, daily, rush/survival/streak, mistakes, SRS due review.
- Training (`/training`): weakness plan, weekly plan, recent form, due-for-review by kind.
- Goals (`/goals`): daily goals, week, humane streak, story/proof XP, medals.
- Profile/Settings (`/profile`, `/settings`).

### Dream Coach / SRS
- FSRS due tracking for puzzles/lessons/endgames/openings/traps.
- Unified due page (`/review`) + puzzle due queue (`/puzzles/review`).
- Mistake→drill→retest loop: attempts/failures scheduled; due items surfaced for review.

## 6) Build, test, deploy

### Key scripts
```bash
npm run dev
npm run typecheck
npm run build
npm test
node scripts/content-report.mjs
bash scripts/make-apk.sh
```

### Content/data scripts
- `scripts/build-openings.mjs`, `build-puzzles.mjs`, `build-avatars.mjs`, `build-sounds.mjs`
- `scripts/build-polyglot-book.mjs` (generates Polyglot book)
- `scripts/merge-chessreps.mjs` (merges local chessreps into packs)
- `scripts/enrich-from-eco-tsv.mjs` (ECO TSV enrichment)
- `scripts/content-report.mjs` (legality/content validation)

### Validation status (latest code pass)
- `npx tsc -b --noEmit`: PASS
- `npm run build`: PASS
- `node scripts/content-report.mjs`: PASS (`0 errors / 21361 checks`; 333 traps, 55 packs, 26 endgames, 16 lessons)
- `vitest`: not fully green in this environment (known unrelated failures: timezone-sensitive goals progress test, i18n content-translation tests)

## 7) Page/screen SVGs (every major page)

SVG wireframes are in `docs/brief/pages/`.

| Page | Route | SVG |
|---|---|---|
| Today / Home | `/` | [home.svg](brief/pages/home.svg) |
| Play Hub | `/play` | [play-hub.svg](brief/pages/play-hub.svg) |
| Play vs Bot | `/play/bot/:botId` | [play-bot.svg](brief/pages/play-bot.svg) |
| Local 2-Player | `/play/local` | [play-local.svg](brief/pages/play-local.svg) |
| League | `/league` | [league.svg](brief/pages/league.svg) |
| Variants Hub | `/variants` | [variants.svg](brief/pages/variants.svg) |
| Variant Setup | `/variants/:id` | [variant-setup.svg](brief/pages/variant-setup.svg) |
| Variant Play | `/variants/:id/play` | [variant-play.svg](brief/pages/variant-play.svg) |
| Game Review | `/review/:id` | [review.svg](brief/pages/review.svg) |
| Puzzles Hub | `/puzzles` | [puzzles-hub.svg](brief/pages/puzzles-hub.svg) |
| Puzzle Rated | `/puzzles/rated` | [puzzle-rated.svg](brief/pages/puzzle-rated.svg) |
| Puzzle Rush | `/puzzles/rush/:mode` | [puzzle-rush.svg](brief/pages/puzzle-rush.svg) |
| Puzzle Mistakes | `/puzzles/mistakes` | [puzzle-mistakes.svg](brief/pages/puzzle-mistakes.svg) |
| Puzzle SRS Review | `/puzzles/review` | [puzzle-review.svg](brief/pages/puzzle-review.svg) |
| Openings | `/openings` | [openings.svg](brief/pages/openings.svg) |
| Opening Trainer | `/openings/trainer/:color` | [opening-trainer.svg](brief/pages/opening-trainer.svg) |
| Opening Lesson | `/openings/lesson/:packId` | [opening-lesson.svg](brief/pages/opening-lesson.svg) |
| Lessons Hub | `/lessons` | [lessons.svg](brief/pages/lessons.svg) |
| Lesson Player | `/lessons/:id` | [lesson-player.svg](brief/pages/lesson-player.svg) |
| Endgames Hub | `/endgames` | [endgames.svg](brief/pages/endgames.svg) |
| Endgame Player | `/endgames/:id` | [endgame-player.svg](brief/pages/endgame-player.svg) |
| Traps Hub | `/traps` | [traps.svg](brief/pages/traps.svg) |
| Trap Lesson | `/traps/:trapId` | [trap-lesson.svg](brief/pages/trap-lesson.svg) |
| Curriculum / Path | `/curriculum` | [curriculum.svg](brief/pages/curriculum.svg) |
| Middlegame Puzzle | `/middlegame/:puzzleId` | [middlegame.svg](brief/pages/middlegame.svg) |
| Analysis | `/analysis` | [analysis.svg](brief/pages/analysis.svg) |
| Games / Review Hub | `/games` | [games.svg](brief/pages/games.svg) |
| Import | `/import` | [import.svg](brief/pages/import.svg) |
| Profile / Me | `/profile` | [profile.svg](brief/pages/profile.svg) |
| Settings | `/settings` | [settings.svg](brief/pages/settings.svg) |
| Training / Coach | `/training` | [training.svg](brief/pages/training.svg) |
| SRS Due Review | `/review` | [review-due.svg](brief/pages/review-due.svg) |
| Goals / Story | `/goals` | [goals.svg](brief/pages/goals.svg) |
| Clones | `/clones` | [clones.svg](brief/pages/clones.svg) |

## 8) Known constraints / notes

- Local-first architecture: no required custom backend server.
- Large external Lichess eval/puzzle/master-PGN datasets were not fully downloaded on-device; opening pipeline uses CC0 ECO TSV + local chessreps and generated Polyglot book.
- Real-device UX verification is still recommended (especially previously reported opening-lesson overflow on specific devices).
- `native/` may exist as unrelated untracked folder in workspace; do not treat as product source.
