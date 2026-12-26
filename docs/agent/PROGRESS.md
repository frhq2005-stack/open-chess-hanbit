# Progress (the agent maintains this; newest facts win)

Status: IN_PROGRESS
Current task: M4 (Data safety)
Last CI run: none
Attempts on current failure: 0

## Done
- M0-M3 framework set up (from native-app branch baseline)
  - M0: ARMv8.0 engine fixes, perft tests, engine restart, verify workflow
  - M1: caught up with origin/main
  - M2: Rules match the web app (gen-fixtures, test framework)
  - M3: Engines never hang or lie (UciSession, fake-engine, engine lock)
- Documentation: AGENTS.md (HANBIT-KIT), DIRECTION.md, CONTEXT.md, ARCHITECTURE.md set up

## Waiting for owner
- GitHub authentication: already completed (user confirmed)
- Push and CI verification needed before M4 can fully proceed
- Next task: M4 - Data safety (backup import/export, SQLite migration, nnue-manifest.json)

## Notes (max 20 lines)
- Repo cloned fresh from GitHub; native-app branch has baseline native work
- M0-M3 framework elements from previous session need re-application or verification
- M4 Data safety: Read src/sync/backup.ts, merge.ts, src/db/db.ts
- Keep SQLiteOpenHelper; do not switch libraries
- M4.1: Import matches web rules (version check, one bad row rejects all, one transaction, newer local rows kept)
- M4.2: Imported games, progress and settings appear in the app, not only in backup_rows
- M4.3: Export the same open-chess envelope. Test web file -> import -> export keeps every row and field
- M4.4: Downloads: require a SHA-256, never accept a blank one. Fix or remove nnue-manifest.json entries that do not match the engine built
- M4.5: Set android:allowBackup="false" unless data extraction rules exclude tokens
- Write native/NOTICES.md
- After CI green: continue M4 tasks, tick rows, commit, delete acceptance lines

