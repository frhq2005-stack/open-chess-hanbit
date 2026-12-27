| requirement or ticket | test or manual check | device | result | date |
|---|---|---|---|---|
| T-001 ROUTEMAP | route table complete (27 real routes + home + catch-all) | repo | ROUTEMAP.md lists all routes | 2026-12-28 |
| T-001 FEATURE-LEDGER | FL-01..FL-14 rows with data | repo | FEATURE-LEDGER.md complete | 2026-12-28 |
| R-PAR-2 content inventory | src/content-inventory.test.ts | repo | 2 tests pass (counts ≥ verified minimums) | 2026-12-28 |
| T-002 PERF.md | build measurements recorded; device budgets listed as pending | this environment | PERF.md has method + build numbers; device measurements pending | 2026-12-28 |
| T-003 Content validator | node scripts/content-validator.mjs; src/content-validator.test.ts (bad fixtures) | repo | all content legal: 52 catalog, 55 packs, 104000 puzzles, 3865 names; bad catalog/puzzle/JSON fixtures flagged | 2026-12-28 |
| T-010 snapshots | src/sync/snapshots.test.ts; npm run typecheck; npm run lint | repo | 10 tests pass; typecheck and lint green | 2026-12-28 |
| T-011 ownership labels | src/features/game/ownership.test.ts; npm run typecheck; npm run lint | repo | 3 tests pass; typecheck and lint green | 2026-12-28 |
| T-012 engine bridge | src/engine/engine.queue.test.ts, src/engine/throttle.test.ts, engine tests; npm run typecheck; npm run lint | repo | 39 engine tests pass (queue, cancel, throttle, existing); typecheck and lint green | 2026-12-28 |
| T-013 arrow geometry (partial) | src/board/arrowPath.test.ts (16 knight cases); npm run typecheck; npm run lint | repo | 3 tests pass; Board.tsx wired to pure function; typecheck/lint green | 2026-12-28 |
