# Evidence Register

## Baseline (2026-12-31)
- Code inspection performed in `/root/open-chess-hanbit` (routes, home, courses, puzzles, review).
- Baseline checks run: `npm run build` (pass), `npx tsc -b --noEmit` (pass), `node scripts/audit-lessons.mjs` (0 errors), `node scripts/content-report.mjs` (0 errors).
- Real UI screenshot capture/masked rendering: **BLOCKED** (no display/browser render pipeline in this Android shell; no supplied screenshot file on disk). Cannot fabricate before/after/masked images.
- Implemented code fixes (evidence: git commits/diffs): home duplicate continue/due/tab cleanup (`a96c111` era home edits pending commit in this pass), courses overflow containment, lesson page avatar/spotlight removal, course tags/matchups/progress insights.
