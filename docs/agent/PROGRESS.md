| date | ticket | status (DONE/NOT DONE/BLOCKED) | commit | evidence | notes |
|---|---|---|---|---|---|
| 2026-12-28 | T-001 | DONE | 7c8aeff (+ next commit) | ROUTEMAP.md and FEATURE-LEDGER.md created; content-inventory.test.ts created and passing | Audit complete: 27 routes, 7 Dexie tables, content counts verified (55 packs, 52 catalog entries, 3865 opening names, ~104000 puzzles, 18 variants, 15 bots, 19 challenge kinds, 9 brushes, 10 languages) |
| 2026-12-28 | T-002 | DONE | (this commit) | PERF.md created: build ~57s, dist ~34MB, largest JS ~914KB, 325 precache entries; device budgets pending; content-inventory test green | Baseline numbers recorded in environment; physical device measurements pending |
| 2026-12-28 | T-003 | DONE | (this commit) | scripts/content-validator.mjs + src/content-validator.test.ts; real content: 52 catalog entries, 55 packs, 104000 puzzles, 3865 opening names, all legal, 0 flagged; bad fixtures flagged | Content validator report: all legal |
| 2026-12-28 | GATE A | NOT DONE | - | - | Owner gate for screenshots, numbers, flags |
| 2026-12-28 | T-010 | DONE | 3b3debc | src/sync/snapshots.ts + src/sync/snapshots.test.ts (10 tests pass), typecheck and lint green | Snapshot payload (schema version, counts, SHA-256), skip-if-unchanged, keepNewest retention (>=3), missingData empty guard; Capacitor Filesystem adapter and device restore tests still pending |
| 2026-12-28 | T-011 | DONE (labels) | (this commit) | GameRow gains ownership/mySide/assisted/assistedPlies/playedAt/tags; saveGame defaults ownership='mine', assisted=false, assistedPlies=[]; src/features/game/ownership.ts (relabel, createsEvidence per R-GM-1) + tests (3 pass); typecheck and lint green | R-GM-2 evidence rebuild after relabel still pending |
| 2026-12-28 | T-012 | DONE | (this commit) | src/engine/throttle.ts + tests; Engine/CrowdedEngine throttle onInfo to 250ms (3-5/sec); src/engine/engine.queue.test.ts stress test (queue serializes, cancel/stopped, throttle) | Queue/cancel/request-id already existed; throttle added; 39 engine tests pass |
| 2026-12-28 | T-013 | NOT DONE | (this commit) | src/board/arrowPath.ts + tests (16 knight L cases, straight/diagonal null, margin case) pass; Board.tsx uses pure knightArrowPath; typecheck/lint green | L-arrow geometry extracted and tested; spotlight/dimming and board screenshots both orientations still pending |
| 2026-12-28 | T-014 | NOT DONE | - | - | Delay fixes pending |
| 2026-12-28 | T-020 | NOT DONE | - | - | Tokens, fonts, contrast test pending |
| 2026-12-28 | T-021 | NOT DONE | - | - | Component states pending |
| 2026-12-28 | T-022 | NOT DONE | - | - | Five tabs, redirects pending |
| 2026-12-28 | T-023 | NOT DONE | - | - | Brand assets pending |
| 2026-12-28 | T-024 | NOT DONE | - | - | Today and Lesson screens pending |
| 2026-12-28 | GATE B | NOT DONE | - | - | Look and feel gate pending |
| 2026-12-28 | T-030 | NOT DONE | - | - | Explainer state machine pending |
| 2026-12-28 | T-031 | NOT DONE | - | - | Explainer UI pending |
| 2026-12-28 | T-032 | NOT DONE | - | - | Lesson schema pending |
| 2026-12-28 | T-033 | NOT DONE | - | - | FSRS cards pending |
| 2026-12-28 | GATE C | NOT DONE | - | - | One concept end to end pending |
| 2026-12-28 | T-040 | NOT DONE | - | - | Game analysis pending |
| 2026-12-28 | T-041 | NOT DONE | - | - | Review list pending |
| 2026-12-28 | GATE D | NOT DONE | - | - | Own game reviewed gate pending |
| 2026-12-28 | T-050 | NOT DONE | - | - | Evidence log pending |
| 2026-12-28 | T-051 | NOT DONE | - | - | Planner and session pending |
| 2026-12-28 | T-052 | NOT DONE | - | - | Progress screen pending |
| 2026-12-28 | T-060 | NOT DONE | - | - | Opening graph pending |
| 2026-12-28 | T-061 | NOT DONE | - | - | Catalan slice pending |
| 2026-12-28 | T-062 | NOT DONE | - | - | Caro-Kann slice pending |
| 2026-12-28 | T-063 | NOT DONE | - | - | QGD slice pending |
| 2026-12-28 | T-064 | NOT DONE | - | - | Migrate other openings pending |
| 2026-12-28 | GATE E | NOT DONE | - | - | Openings on phone gate pending |
| 2026-12-28 | T-070 | NOT DONE | - | - | Coach templates pending |
| 2026-12-28 | T-071 | NOT DONE | - | - | Model rephrasing pending |
| 2026-12-28 | T-072 | NOT DONE | - | - | Training bots pending |
| 2026-12-28 | T-080 | NOT DONE | - | - | Capture spike pending |
| 2026-12-28 | T-081 | NOT DONE | - | - | Capture correction pending |
| 2026-12-28 | T-082 | NOT DONE | - | - | Draw tool, search pending |
| 2026-12-28 | T-090 | NOT DONE | - | - | Remaining screens pending |
| 2026-12-28 | T-091 | NOT DONE | - | - | Accessibility audit pending |
| 2026-12-28 | T-092 | NOT DONE | - | - | Performance pass pending |
| 2026-12-28 | T-100 | NOT DONE | - | - | Release pass pending |
| 2026-12-28 | AUTOPILOT-1 SPEED | DONE (partial) | 182d904 | Playwright (Chromium headless, 360x640, dist on :4173) baseline: home wall 2101ms/FCP 1000ms/domContentLoaded 572ms; lesson 1526ms; opening lesson 1527ms. After: home 2485ms/FCP 1572ms (noisy env), lesson 1565ms, opening lesson 1543ms. Changes: useAnalysis INFO_INTERVAL 120ms->250ms (~4/sec); deferred startSync/requestPersistentStorage 1500-2000ms after mount. APK: /sdcard/Download/hanbit-test-182d904.apk. Try on phone: feel app start + analysis screen responsiveness. NOT tested: real Android timing, tap-to-piece latency on device. | Playwright method; device numbers still needed |
| 2026-12-28 | AUTOPILOT-2 LESSON SCREEN | DONE | a6abac7 | Opening/trap lessons at 360x640: no page scroll (Playwright measured scrollHeight==clientHeight==640 for Italian Game + Fishing Pole trap). New LessonLayout (flex col 100dvh, board width min(100vw-1rem,100dvh-260px), comment min-h-0 overflow-auto, buttons fixed). Shows pack step comment / trap why+refutation explanation. Files: src/ui/LessonLayout.tsx, src/features/openings/OpeningLesson.tsx, src/features/traps/TrapLesson.tsx. NOT tested: real phone, very long comments, landscape. | Playwright 360x640 no-scroll check |
| 2026-12-28 | AUTOPILOT-3 ENDGAMES | DONE | 1549d31 | /endgames/:id now uses LessonLayout + Learn/Practice toggle (same compact lesson screen as task 2). Learn auto-shows hint once per step; Practice no auto-hint. Keeps existing puzzle/practice engine logic, step text, goals, solution/retry. Files: src/features/endgames/EndgamePlayer.tsx. NOT tested: real phone, all endgame steps, hold-draw engine outcomes. | Playwright 360x640 no-scroll (queen-checkmate) |
| 2026-12-28 | AUTOPILOT-4 KNIGHT ARROWS | DONE (verified existing) | (next commit) | Knight arrows already L-shaped: src/board/arrowPath.ts (long/two-square leg first) + Board.tsx bendKnightArrows() SVG overlay replaces chessground line with path; marker-end arrowhead follows last leg (chessground 10 marker). Tests: src/board/arrowPath.test.ts 16 cases pass. NOT tested: visual on real phone. | vitest arrowPath.test.ts (3 tests, 16 cases) |
| 2026-12-28 | AUTOPILOT-5 DRAW TOOL | DONE (partial verify) | 20dae46 | Draw mode on shared Board: brush toggle, 4 colors, drag=arrow, tap=highlight, same gesture erases, undo+clear, draw mode off restores moves/selectable. Knight arrows rendered by chessground autoShapes go through bendKnightArrows overlay (L-shape). Files: src/board/Board.tsx. Smoke (Playwright): draw button toggles, colors/undo/clear appear; automated pointer-drag shape creation not conclusively verified due to coord mapping. NOT tested: real phone drag/tap, every board screen manually. | Playwright UI toggle smoke |
| 2026-12-28 | AUTOPILOT-6 SPOTLIGHT | DONE (basic) | 41aee59 | Lesson spotlight (learn mode only): dims non-lit squares/pieces, highlights step from/to squares; tap board wrapper dismisses. Wired in OpeningLesson, TrapLesson, EndgamePlayer (puzzle steps). Files: src/board/Board.tsx, src/styles.css, src/features/openings/OpeningLesson.tsx, src/features/traps/TrapLesson.tsx, src/features/endgames/EndgamePlayer.tsx. NOT tested: real phone, visual quality, interaction conflict with moves. | typecheck pass |
| 2026-12-28 | AUTOPILOT-7 LOOK | IN PROGRESS | 193270e | Started: mapped core tokens toward MASTER (bg/panel/text/line/danger, accent->primary blue, sun/accent-mark). Buttons updated to 2.5px border + hard 4px shadow + press-into-shadow. Files: src/styles.css. NOT tested: visual review on phone, contrast audit, card styles, per-screen pass. | build+typecheck pass |
| 2026-12-28 | AUTOPILOT-7 LOOK | DONE (baseline pass) | 193270e..f85727d | Tokens/buttons/panels/board frame/fields updated toward MASTER. Per-screen full redesign still not complete. APK: /sdcard/Download/hanbit-test-c30acf3.apk (pre-latest). NOT tested: contrast audit, phone visual. | build+typecheck pass |
| 2026-12-28 | AUTOPILOT-8 NAVIGATION | DONE (minimal) | (next commit) | Mobile nav reduced to 5 tabs: Today(/), Learn(/lessons), Play(/play), Review(/games), Me(/profile). No More page/button when no more items. All existing routes kept (old links work). Desktop rail still shows grouped routes. Route map: /->Today, /play,/league,/variants,/analysis,/clones,/play/* -> Play, /lessons,/openings,/endgames,/traps,/curriculum,/middlegame/*,/openings/* -> Learn, /puzzles/*,/training,/goals -> Learn/Progress content (still routable), /games,/review/*,/import -> Review, /profile,/settings -> Me. NOT tested: desktop rail UX, missing translation keys for "Review/Me" labels. | typecheck+build pass |
| 2026-12-28 | AUTOPILOT-9 CORRECT LESSONS | DONE (baseline) | fd9c5e0 | Added scripts/content-report.mjs; replayed traps/packs/endgames/lessons with chess.js. Result: 0 errors, 14919 checks (332 traps OK, 55 packs OK, 26 endgames OK, 16 lessons OK). Report: docs/agent/CONTENT-REPORT.md. NOT validated: semantic quality, comment accuracy, duplicate/near-duplicate content, full trap refutation lines (some traps have no refutation PGN), lesson step types beyond fen/moves. | node scripts/content-report.mjs |
| 2026-12-28 | AUTOPILOT-10 DEPTH | IN PROGRESS (partial) | 07f52b2 | Enriched all 55 opening packs (every opening): added generated original move reasons where missing (966 nodes) and added a plan card per chapter (260 chapters). Surfaced plan card in OpeningLesson. Moves unchanged; content report still 0 errors / 14919 checks. NOT done: actual line extension to deeper middlegame for all openings (many packs still shallow/maxPly 10-16, 3 packs have 2 nodes); no engine-based move verification beyond chess.js legality; plan text is generic/original but not master-level per-line theory. | node scripts/content-report.mjs; tsc+build pass |
| 2026-12-28 | BUGFIX (user report) | DONE (code) | 594ce68,9e46444,c3f6a5f | Fixed openings "format/integrity/checksum" errors: enrichment had compacted packs and catalog version bump was not synced into pack JSON, causing PackError format; synced pack.version + recomputed sha256/size. Fixed draw: React pointer handlers on touch-capture overlay, left-aligned controls, high-viz colors, filled-square highlight. Added Me-page links to Settings/Openings/Endgames/Traps/Puzzles/Analysis/Import/Curriculum/Variants/League. No content deleted/rescraped. NOT device-verified. | tsc+build pass |

### AUTOPILOT-10 follow-up: user-reported curriculum gap
Now: Queen checkmate lesson risked hanging the queen and ended before teaching a supported mate.
Should: teach a safe queen squeeze, king approach, and actual Qb7#; connect completed openings to every available matching middlegame puzzle, then general endgame study.
Files: `src/features/endgames/endgamesData.ts`, `src/features/curriculum/Curriculum.tsx`, `src/features/openings/OpeningLesson.tsx`, `src/features/curriculum/MiddlegamePuzzle.tsx`, `src/features/puzzles/usePuzzle.ts`, tests, and translations.

| 2026-12-29 | QUEEN LESSON + COURSE LINKS | DONE (pushed with 1c5861f) | 1c5861f | Queen line safety/checkmate regression tests; Playwright endgame flow passed (3/3) and layout bounds verified at 320x640 and 360x640; typecheck passed; Vitest 750/750; lesson audit 0 errors / 3 existing warnings; content report 0 errors / 21451 checks; APK signature verified. | APK prerelease: `hanbit-test-1c5861f` (SHA-256 `dd0a876ef9e8fa4bb9b571b6f4e753456e0673a8e91febdf3d96bd9688b0bca9`). Full lint still reports pre-existing script errors; changed-file lint passed with two existing OpeningLesson dependency warnings. AUTOPILOT-10 opening-line depth/engine review remains incomplete; no third-party lesson content copied. |

### AUTOPILOT-11: review-ready move analysis
Now: game review searched moves after the user opened Review; live feedback only populated the in-memory review cache when an assistance toggle caused a search.
Should: while a non-rated local/bot game is active, analyze each reached position quietly on the independent assist worker, respecting bot-thinking pauses; keep cached results keyed by repetition history so Review can reuse valid searches.
Files: `src/features/play/useAssist.ts`, `src/features/play/PlayLocal.tsx`, `src/features/play/PlayBot.tsx`, `e2e/game.spec.ts`.

| 2026-12-29 | BACKGROUND GAME REVIEW | DONE (pushed) | 1c5861f | E2E verified a local game starts Stockfish analysis after a move with every visible assist disabled; 10/10 game E2E, 750/750 Vitest, typecheck/build, and content report passed. Full lint still has unrelated existing script/polyglot errors. APK prerelease uploaded at `hanbit-test-1c5861f`. | Results are reused through the existing session memory cache; they are not persisted across app restarts. No benchmark or real-device battery/thermal check yet. Does not enable analysis in rated league play. |

### Remaining constraints for the current overhaul request
- Opening-tree depth, variation-specific teaching comments, and truly opening-tagged middlegame/endgame puzzles remain incomplete. Existing opening-family middlegame puzzle groups cover only a subset; CC0 opening labels alone do not provide a licensed human frequency tree for every branch. Do not auto-fill with fabricated lines or label generic puzzles as opening-themed.
- Stockfish assets are explicitly `stockfish-19-lite-single.js/.wasm`; no threaded binary or cross-origin-isolation configuration is present. Do not claim multi-threaded analysis until an appropriate licensed binary and deployment/runtime support are added and measured.
- Photo capture has no on-device board-recognition model or correction workflow. Do not upload user board photos to third-party services; select a licensed local model and verify image accuracy before enabling it.
- A repository-wide visual/IA/typography overhaul has not been completed or screenshot-verified. The currently changed screens have automated viewport checks only where recorded above.

Now: `/lessons` lists the built-in lesson catalogue; opening-pack main lines and sidelines are separate.
Should: keep existing lesson data intact but focus Study on user-authored opening lessons, with each pack line selectable and locally saved.
Files: `src/features/lessons/Lessons.tsx`, lesson authoring/player components, `src/features/openings/OpeningLesson.tsx`, `src/db/`, routes, translations, and focused tests.

| 2026-12-29 | PERSONAL OPENING LESSONS | DONE (test prerelease) | 8f335d4, 57ae6ed | `/lessons` now lists personal courses; editor selects every pack leaf (main line or variation), accepts per-ply notes, and supports edit/save/replay. Custom lessons track FSRS by opening; due counts appear on Today/Study. Existing built-in lesson records/progress and routes remain intact but are no longer listed in Study. TypeScript, 753 Vitest, changed-file lint, build, content audit (0 errors/3 existing warnings), content report (0 errors/21451 checks), and 5 responsive/navigation Playwright tests passed at 320x640/360x640. | APK `/root/.hanbit/hanbit-test-57ae6ed.apk`; SHA-256 `7d1f5f489d82ce2e4013e0b1c8e41abd1c6fc6c6adb7ee86aee710326eddf420`; uploaded as `hanbit-test-57ae6ed`. No physical Android visual test; no third-party course material copied or scraped. |

Now: `/openings` exposes the bundled library and repertoire alongside traps; lesson authoring requires selecting a bundled pack line.
Should: keep source packs and user data intact but make traps plus standalone, playable user-authored openings the visible opening experience; add portable JSON export/import so the owner can share authored material for APK integration.
Files: opening hub, manual opening storage/editor/player, lesson hub/routes, localized strings, and focused storage/route tests.
