# Hanbit Web App Agent Instructions

## Local APK Build

Local APK: `bash scripts/make-apk.sh`. Never build with Gradle on the phone. After changes to `android/`, Capacitor plugins or native code, delete `~/.hanbit/shell.apk` and rerun.

## Repository

This is the Hanbit Chess web app (React + Capacitor). The native Android rewrite is cancelled. Work on the `web/best` branch from `origin/main`.

**Base APK**: `/storage/emulated/0/download/opencode/hanbit-release-0.16.0.debug.apk` (18.4 MB, v0.16.0 debug APK from GitHub releases). This APK is the project debugging base.

## Current State

- **Branch**: `web/best` at commit `33ec803` "feat: add Hanbit Chess v0.16.0 debug APK for debugging"
- **Version**: 0.16.0 (APK), 0.16.1 pending version bump for final release
- **Build status**: `npm run build` passes, `npm run typecheck` passes
- **APK in repo**: `hanbit-release-0.16.0.apk` present on `web/best` branch, pushed to GitHub
- **Direct download**: `https://github.com/frhq2005-stack/open-chess-hanbit/raw/web/best/hanbit-release-0.16.0.apk`
- **CI workflow**: `.github/workflows/apk-shell.yml` triggers on `web/best` pushes

## W0–W9 Task Status (from PROGRESS.md)

| Task | Status | Notes |
|------|--------|-------|
| **W0** | ✅ Complete | Project verification & baseline |
| **W1** | ✅ Complete | UI Polish & Consistency |
| **W2** | ✅ Complete | Bot & Challenge Improvements |
| **W3** | ✅ Complete | League System Enhancements |
| **W3.5** | ✅ Complete | Opening Trainer Enhancements |
| **W4** | ✅ Complete | Goals & Progress System |
| **W5** | ✅ Complete | Variant & Fairy-Stockfish Polish |
| **W6** | ✅ Complete | Performance & Offline Optimizations |
| **W7** | ✅ Complete | Accessibility & Internationalization |
| **W8** | ✅ Complete | Bug Fixes & Edge Cases |
| **W9** | 🔄 In Progress | Final Polish & Release Prep — version bump, final build, APK generation, commit, push |

## Workflow

- Push after every working step
- Keep PROGRESS.md current
- Never claim success without a green CI run ID or a measurement you ran
- APK production: push branch web/best → "APK shell" workflow runs → bash scripts/make-apk.sh → APK in ~/storage/downloads or /sdcard/Download
- Resume from NEXT.md if interrupted

## Key Files

- `docs/agent/MASTER.md` — Project control document (new, replaces all earlier briefs)
- `docs/agent/DECISIONS.md` — Differences between MASTER.md claims and repository reality
- `docs/agent/PROGRESS.md` — W0-W9 task tracking and completion status
- `docs/agent/TASKS.md` — W0-W9 task definitions
- `docs/agent/NEXT.md` — Next ticket/step (resume point if interrupted)
- `package.json` — Version 0.16.0, bump to 0.16.1 for final release
- `hanbit-release-0.16.0.apk` — Debug APK in web/best branch
- `scripts/make-apk.sh` — Local APK build script

## APK Production

```bash
# Build web app
npm run build     # Vite build — ~19s, 325 precache entries

# Generate APK
bash scripts/make-apk.sh  # ~15-20s, produces debug APK

# Push to trigger CI
git add .
git commit -m "feat: ..."
git push origin web/best  # triggers "APK shell" workflow
```

## Resuming from Interruption

If interrupted, check `NEXT.md` for the next eligible ticket. Work resumes from there. Never fake completion, weaken tests, silently drop a requirement, or rewrite the app without need.