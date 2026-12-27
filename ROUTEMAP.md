# ROUTEMAP

Method: list routes from the router file (`src/ui/routes.ts`); grep for tables in the Dexie schema (`src/db/db.ts`); list `src/data`, `public`, `src/assets`; count every content set from data files; open every route at 360x640 and capture it; record library versions from the lockfile.

Each route maps to its **current section** (from the route's `nav`/`section` in `src/ui/routes.ts`) and its **new home** per the IA in MASTER.md section 7 (Today, Learn, Play, Review, Me). R-IA-1: every old route maps to one new home; old links redirect.

## Routes

| Route | Current section | New home | Notes |
|-------|----------------|-----------|-------|
| `''` (home) | - | Today | dashboard; continue, session, due reviews, one game finding, puzzle |
| `play` | play | Play | quick game, bots, challenges |
| `play/bot/:botId` | play | Play | bot game (league rivals included) |
| `play/local` | /play | Play | two players |
| `league` | play | Play | find rivals, rated games |
| `variants` | play | Play | variants hub |
| `variants/:id` | /variants | Play | variant setup |
| `variants/:id/play` | /variants | Play | variant play |
| `clones` | /play | Play | custom bot clones |
| `puzzles` | progress | Learn (Tactics) | puzzle hub; Today shortcut |
| `puzzles/rated` | /puzzles | Learn (Tactics) | rated puzzles |
| `puzzles/daily` | /puzzles | Learn (Tactics) | daily puzzle |
| `puzzles/rush/:mode` | /puzzles | Learn (Tactics) | puzzle rush, streak mode |
| `puzzles/mistakes` | /puzzles | Learn (Tactics) | mistake puzzles |
| `lessons` | learn | Learn | lesson catalogue |
| `lessons/:id` | /lessons | Learn | lesson player |
| `openings` | learn | Learn | opening library |
| `openings/trainer/:color` | /openings | Learn | opening trainer |
| `endgames` | learn | Learn | endgame hub |
| `endgames/:id` | /endgames | Learn | endgame lesson |
| `training` | / | Learn | weaknesses/practice training |
| `goals` | / | Me | progress, goals, achievements |
| `analysis` | play | Review | post-game analysis |
| `games` | progress | Review | my games, study, other |
| `review/:id` | /games | Review | game review |
| `import` | progress | Review, Import | imports from paste, file, share, chess sites |
| `profile` | settings | Me | user profile, stats, settings |
| `settings` | settings | Me | customize, accounts and sync, backup, settings |
| `*` (catch-all) | - | - | NotFound |

Legend: `/play` etc. are sub-paths of the new homes.

## Redirects (R-IA-1)

Old routes listed above have one new home each. Old links redirect to the new home route.

## Data sets

Dexie tables (from `src/db/db.ts`, `OpenChessDB`): games, puzzleAttempts, repertoire, lessonProgress, kv, clones, openingPacks (7 total; 5 are sync tables per `SYNC_TABLES`).

| Data set | Source | Count |
|-----------|--------|-------|
| Opening packs | `public/opening-packs/*.json` | 55 files |
| Opening catalog | `public/data/opening-catalog.json` | 52 entries |
| Opening names/positions | `public/data/openings.json` | 3865 keys |
| Puzzles | `public/data/puzzles/*.json` (26 rating files + index) | ~104,000 |
| Assets (SVG/WebP/license) | `src/assets` | 180 svg, 3 webp, 9 md |
| Fairy-Stockfish engine | `public/fairy/` | 4 files (ffish.js, ffish.wasm, fairy-stockfish.js, fairy-stockfish.wasm) |
| Stockfish engine | `public/stockfish/` | 2 files (stockfish-19-lite-single.js, .wasm) |

## Library versions (from lockfile)

See `package-lock.json` (dependencies recorded there).
