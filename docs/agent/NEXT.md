# NEXT.md — Hanbit Chess Next Ticket

## First Eligible Ticket: W9 Final Polish & Release Prep

**Ticket**: W9 — Final Polish & Release Prep  
**Status**: In Progress — ready to start  
**Priority**: High — blocks release and CI green run ID  
**Resumes from**: Interruption point (if any) — check this file for next step

### Ticket Goal

Complete all remaining W0–W9 tasks to produce a finalized v0.16.1 release:
- Bump version in `package.json` from 0.16.0 to 0.16.1
- Run final `npm run build` and verify
- Generate APK via `bash scripts/make-apk.sh`
- Commit all changes with descriptive message
- Push `web/best` branch to trigger CI "APK shell" workflow
- Record green CI run ID as success measurement
- Update PROGRESS.md with full W0-W9 completion
- Write W9 summary paragraph

### Why This Ticket

- W0–W8 are confirmed complete per PROGRESS.md
- W9 is the final gate before release
- Without W9 completion, no green CI run ID or release APK
- User explicitly asked for APK and verification state

### Sub-tasks (order matters)

| # | Sub-task | Evidence/Exit Condition |
|---|----------|-------------------------|
| 1 | **Bump version** in `package.json` from `0.16.0` to `0.16.1` | `package.json` version field updated; `npm run typecheck` still passes |
| 2 | **Final build** run `npm run build` | Build succeeds in ~19s; dist/ generated with 325 precache entries |
| 3 | **Generate APK** run `bash scripts/make-apk.sh` | Debug APK produced at `/sdcard/Download/hanbit-release-aa98c8c.apk` or similar path |
| 4 | **Commit all changes** `git add . && git commit -m "feat(w0-w9): complete W0 through W9 tasks"` | All changes committed locally |
| 5 | **Push to trigger CI** `git push origin web/best` | CI "APK shell" workflow triggers; green run ID recorded |
| 6 | **Update PROGRESS.md** mark W9 complete, add summary paragraph | PROGRESS.md fully current with all W0-W9 markings |
| 7 | **Write W9 summary** 1-paragraph summary of W0–W9 achievements | Summary documented in PROGRESS.md |

### Current Barriers

- Version must be bumped in `package.json` (currently 0.16.0)
- Final build and APK generation needed
- Commit and push required to trigger CI
- PROGRESS.md needs W9 marking and summary

### Exit Conditions (ticket done when)

- [ ] `package.json` version = `0.16.1`
- [ ] `npm run build` succeeds with no errors
- [ ] APK generated and verified (size ~15-18 MB depending on debug/release)
- [ ] Commit pushed to `origin/web/best`
- [ ] CI workflow produces green run ID
- [ ] PROGRESS.md updated: "W9 complete" with summary
- [ ] MASTER.md and DECISIONS.md consistent with repository state

### Resumption Rule

If interrupted at any point, check this file for the last completed sub-task and resume from the next one. Do not fake completion — each sub-task must have genuine evidence (build passes, APK generated, CI green, etc.).

---

*If interrupted, resume from this file.*