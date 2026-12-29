Ticket: Hanbit learning ecosystem - continue in bounded vertical slices
Step: source-backed opening depth and themed puzzles after current local changes are reviewed
Branch: web/best
Last green: current worktree typecheck/build, Vitest 750/750, game E2E 10/10, content report 0 errors/21451 checks
Resume by: Read docs/agent/AUTOPILOT.md and docs/agent/PROGRESS.md. Do not claim the broad overhaul is complete.

Done this session:
- 193270e/2d3d6cc/c4f5585/f85727d: LOOK baseline (tokens, hard-shadow buttons/panels, board frame, fields).
- e964654: NAVIGATION 5 tabs (Today/Learn/Play/Review/Me), no More sheet when empty; old routes kept.
- fd9c5e0: CONTENT validator + report (0 errors, 14919 checks).
- 07f52b2: DEPTH partial - all 55 opening packs enriched with original move reasons (966 nodes) + plan card per chapter (260). Plan card shown in OpeningLesson.
- Pushed commit `1c5861f`: repaired queen-checkmate lesson; connected available opening-family middlegame puzzles and curriculum lessons; corrected final-reply puzzle completion; quiet background analysis for every reached position in non-rated local/bot games, reusing the review cache. New E2E proves local-game analysis starts while all visible assists are disabled. Test APK prerelease: `hanbit-test-1c5861f`.

Still needed for AUTOPILOT-10:
- Extend actual lines to middlegame for EVERY opening (many still shallow; 3 packs have only 2 nodes: french-defense, royal-english, sicilian-defense).
- Add per-move reasons for any newly added moves and verify every move with chess.js (+ engine where possible).
- Keep content original (no copied Ochess/book text). Mark unclear items "needs review".

Still needed for the latest user request:
- All-opening, all-variation middlegame depth and genuinely opening-tagged middlegame/endgame puzzles. Current opening-name data is CC0 but doesn't match most variation leaves; current family puzzle groups cover only a subset. Find/verify licensed frequency/PuzzleTags data before extending rather than generating arbitrary theory.
- Multi-thread Stockfish: current bundled runtime is explicitly single-threaded; a threaded build plus web hosting/runtime isolation support and device measurements are prerequisites.
- Board-photo import: no local vision model exists. Select an appropriately licensed model and validate recognition/correction on a test set before wiring image capture to Analysis/Play/Puzzle.
- Broad all-screen IA/design/typography overhaul, screenshot verification, and real-device performance/battery measurements remain incomplete.

Blockers/notes:
- No engine binary wired in node scripts; chess.js legality verified only.
- JSON packs were compacted by enrichment script (functional, but noisy diffs).
- Real-device UX/perf/draw-drag still not verified.
- Background game analysis results use the existing in-memory review cache; they are not persisted across app restarts. Rated league games are intentionally excluded.
