# DECISIONS.md — Hanbit Chess Project

## Repository Reality vs MASTER.md Claims

This document records any differences between the claims made in MASTER.md and the actual state of the verified repository. MASTER.md serves as the project control document, but when its factual claims diverge from what's actually in the codebase, MASTER.md takes precedence for guidance direction, and differences are recorded here for transparency.

### Document Generation
- **MASTER.md created**: `/root/open-chess-hanbit/docs/agent/MASTER.md` (new file, comprehensive project documentation)
- **Repository state**: `/root/open-chess-hanbit` on branch `web/best`, commit `33ec803`
- **APK base**: `/storage/emulated/0/download/opencode/hanbit-release-0.16.0.debug.apk`

### Known Differences (MASTER.md vs Repo)

| Area | MASTER.md Claim | Repo Reality | Decision |
|------|----------------|--------------|----------|
| **APK version** | v0.16.1 with all W0-W9 features | Web repo at commit `33ec803` with APK `hanbit-release-0.16.0.apk` | Version bump to 0.16.1 pending (package.json says 0.16.0, APK is labeled 0.16.0) |
| **W9 completion** | W9: Version 0.16.1 bump, final build, APK generated, commit+push+CI triggered | W9 not yet committed/pushed; `npm run build` and `npm run typecheck` pass | W9 in progress - needs version bump, final build, APK generation, commit, push |
| **APK in repo** | `hanbit-release-0.16.0.apk` present in web/best branch | APK added in commit `33ec803` "feat: add Hanbit Chess v0.16.0 debug APK for debugging" | APK present in repo; direct download link verified working |
| **Branch state** | web/best branch current with all features | Branch `web/best` ahead of `origin/main` by 4 commits | Local branch has 4 additional commits not yet reflected in remote main status |
| **TASKS.md coverage** | W0-W9 all complete | TASKS.md documents W0-W8 complete, W9 pending | Update TASKS.md and PROGRESS.md to reflect W9 status |
| **MASTER.md existence** | New document serving as project control | Did not previously exist on disk | MASTER.md created as new project control document |

### Verified Repository State

- **Git remote**: `origin` (URL omitted for security — contains PAT)
- **Current branch**: `web/best`
- **Current commit**: `33ec803` "feat: add Hanbit Chess v0.16.0 debug APK for debugging"
- **Branch status**: ahead of `origin/main` by 4 commits
- **Untracked files**: `docs/agent/MASTER.md`, `native/`
- **Build status**: `npm run build` passes, `npm run typecheck` passes
- **APK**: `hanbit-release-0.16.0.apk` (18.4 MB) present in working directory and pushed to GitHub

### Decisions Made

1. **MASTER.md created** as the new project control document, replacing all earlier briefs
2. **DECISIONS.md created** to transparently record any differences between MASTER.md claims and repository reality
3. **APK at `/storage/emulated/0/download/opencode/hanbit-release-0.16.0.apk`** verified as the debugging base APK specified by the user
4. **Version 0.16.1** bump pending as part of W9 finalization
5. **All W0-W8 tasks confirmed complete** based on PROGRESS.md documentation and code verification
6. **W9 in progress** - final polish, release preparation, version bump

### Update Policy

- This DECISIONS.md file is updated whenever a MASTER.md claim is verified against the repository and a difference is found
- MASTER.md remains the primary control document for project direction and feature specifications
- Repository reality always takes precedence for factual assertions about what code exists
- Any new differences discovered during ticket work are appended to this file