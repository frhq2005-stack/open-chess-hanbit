Ticket: AUTOPILOT-10 (DEPTH) - continue
Step: deepen/extend actual move lines to middlegame for all openings
Branch: web/best
Last green: 07f52b2 (typecheck+build pass, content report 0 errors/14919 checks)
Resume by: Read docs/agent/AUTOPILOT.md and docs/agent/PROGRESS.md. Continue AUTOPILOT-10.

Done this session:
- 193270e/2d3d6cc/c4f5585/f85727d: LOOK baseline (tokens, hard-shadow buttons/panels, board frame, fields).
- e964654: NAVIGATION 5 tabs (Today/Learn/Play/Review/Me), no More sheet when empty; old routes kept.
- fd9c5e0: CONTENT validator + report (0 errors, 14919 checks).
- 07f52b2: DEPTH partial - all 55 opening packs enriched with original move reasons (966 nodes) + plan card per chapter (260). Plan card shown in OpeningLesson.

Still needed for AUTOPILOT-10:
- Extend actual lines to middlegame for EVERY opening (many still shallow; 3 packs have only 2 nodes: french-defense, royal-english, sicilian-defense).
- Add per-move reasons for any newly added moves and verify every move with chess.js (+ engine where possible).
- Keep content original (no copied Ochess/book text). Mark unclear items "needs review".

Blockers/notes:
- No engine binary wired in node scripts; chess.js legality verified only.
- JSON packs were compacted by enrichment script (functional, but noisy diffs).
- Real-device UX/perf/draw-drag still not verified.
