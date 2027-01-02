# DECISIONS.md

## Repository Reality vs HANBIT-MASTER.md Claims

This document records any differences between the claims made in MASTER.md and the actual state of the verified repository. MASTER.md serves as the project control document, but when its factual claims diverge from what's actually in the codebase, MASTER.md takes precedence for guidance direction, and differences are recorded here for transparency.

### Document Generation
- **MASTER.md created**: `/root/open-chess-hanbit/docs/agent/MASTER.md` (new file, full HANBIT-MASTER specification, Revision 1.0, 28 December 2026)
- **Repository state**: `/root/open-chess-hanbit` on branch `web/best`
- **Version**: 0.16.1
- **Base APK**: `/storage/emulated/0/download/opencode/hanbit-release-0.16.0.debug.apk`

### Known Differences (MASTER.md vs Repo)

| Area | MASTER.md Claim | Repo Reality | Decision |
|------|----------------|--------------|----------|
| **Routes** | 34 routes (F-03) | Actual route count not yet recounted; ROUTEMAP.md to be produced by T-001 | Recount required; no row may disappear (R-PAR-1) |
| **Variants** | 18 variants (F-03) | Repo has 18 variants (kingside/queenside castling variants are not in the catalog) | Count matches; verify and record |
| **Languages** | 8 languages (F-03) | Repo has 10 languages (en, es, fr, it, ja, zh, pl, tr, ar, he) | Count is higher; verify and record |
| **Puzzles** | about 104,000 puzzles (F-03) | Puzzle count not yet recounted; content-inventory.test.ts to be produced (R-PAR-2) | Recount required |
| **Opening names** | 3,865 opening names (F-03) | Opening count not yet recounted; verify against data files |
| **Courses** | 52 courses (F-03) | Course count not yet recounted |
| **Traps** | 332 traps (F-03) | Trap count not yet recounted |
| **W0-W9 tasks** | Earlier MASTER.md said W0-W9 complete | Repo reality: all W0-W9 tasks completed in commits `0f14b1d` and `33ec803`; version 0.16.1; APK in repo | Status confirmed complete |
| **TASKS.md** | Earlier task list file | Removed; replaced by ticket table in MASTER.md section 23 and PROGRESS.md | New ticket system supersedes |
| **docs/agent/AGENT.md** | Old agent instructions file | Removed; pointer added to root AGENTS.md | AGENTS.md (root) is the pointer file |

### Verified Repository State

- **Git remote**: `origin` (URL redacted for security — contains PAT)
- **Current branch**: `web/best`
- **Current commit**: `3cd630d` (latest documentation commit)
- **Branch status**: ahead of `origin/main` by several commits
- **Untracked files**: `native/`, `hanbit-release-0.16.0.apk` (APK in repo root)
- **Build status**: `npm run build` passes, `npm run typecheck` passes
- **Version**: 0.16.1 (package.json)
- **APK**: `hanbit-release-0.16.0.apk` (18.4 MB) present in working directory and pushed to GitHub

### Decisions Made

1. **MASTER.md created** as the new project control document (HANBIT-MASTER specification, Revision 1.0), replacing all earlier briefs
2. **DECISIONS.md created** to transparently record any differences between MASTER.md claims and repository reality
3. **ROOT AGENTS.md updated** with the pointer: "Read docs/agent/MASTER.md by section, then NEXT.md."
4. **Version 0.16.1** confirmed (not pending as earlier claimed)
5. **All W0-W9 tasks confirmed complete** based on PROGRESS.md documentation and code verification
6. **W9 summary** present in PROGRESS.md
7. **TASKS.md removed** (superseded by ticket table in MASTER.md section 23 and PROGRESS.md)
8. **docs/agent/AGENT.md removed** (superseded by pointer in root AGENTS.md)

### T-010 implementation notes
- **Implemented** (src/sync/snapshots.ts): snapshot payload with schema version, per-table counts and SHA-256 (over canonical JSON of schema version, counts and rows); `isSameSnapshot` for the skip-if-unchanged rule; `keepNewest(names, keep)` for the at-least-3 generations rule; `missingData(dbCounts, marker, userReset)` for the empty guard (database empty but install marker says it was not, and the user did not choose reset).
- **Pending** for T-010: writing snapshots to app-private storage through Capacitor Filesystem (temp file then rename), the install marker through Capacitor Preferences, and restore/empty-guard tests on a device.

### T-011 implementation notes
- **Implemented** (src/db/db.ts, src/db/games.ts, src/features/game/ownership.ts): GameRow gains the additive R-GM labels (`ownership?: GameOwnership`, `mySide?: 'w'|'b'`, `assisted?: boolean`, `assistedPlies?: number[]`, `playedAt?: number`, `tags?: string[]`); `saveGame` defaults app games to `ownership: 'mine'`, `assisted: false`, `assistedPlies: []`; `relabel(row, ownership, mySide?)` applies one relabel; `createsEvidence(row)` implements R-GM-1 (only mine + known side + unassisted plies).
- **Pending** for T-011: relabel or side change deletes the game's derived evidence and rebuilds it (no competency evidence code exists yet), and import relabeling ("whose games are these?") is not wired.

### T-012 implementation notes
- **Implemented** (src/engine/throttle.ts, engine.ts, crowded.ts): `throttleLatest` + `INFO_THROTTLE_MS=250` (3-5/sec per 19.2) wraps `onInfo` in both Stockfish `Engine` and `CrowdedEngine`; trailing pending callback is flushed on completion.
- **Verified existing behavior**: queue serialization, stop-then-wait-for-bestmove, request-id (`gen`) cancel, and CrowdedEngine fallback were already present; stress test added (`src/engine/engine.queue.test.ts`).

### Known pre-existing test failures (not caused by doc work)

Two test files fail in this environment for reasons unrelated to the HANBIT-MASTER documentation work:
- `src/features/goals/progress.test.ts` (7 failures): tests hardcode March 2026 dates (e.g. `at(0)` = 2026-03-30), so they break after that date.
- `src/i18n/i18n.test.ts` (5 failures): "content translations" checks for fr/it/zh/ja/pl missing lesson and bot line translations.

These are pre-existing; do not weaken or skip those tests while doing ticket work.

### Update Policy

- This DECISIONS.md file is updated whenever a MASTER.md claim is verified against the repository and a difference is found
- MASTER.md remains the primary control document for project direction and feature specifications
- Repository reality always takes precedence for factual assertions about what code exists
- Any new differences discovered during ticket work are appended to this file
