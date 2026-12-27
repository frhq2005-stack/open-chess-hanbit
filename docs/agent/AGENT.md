# Hanbit Web App Agent Instructions

## Local APK Build

Local APK: `bash scripts/make-apk.sh`. Never build with Gradle on the phone. After changes to `android/`, Capacitor plugins or native code, delete `~/.hanbit/shell.apk` and rerun.

## Repository

This is the Hanbit Chess web app (React + Capacitor). The native Android rewrite is cancelled. Work on the `web/best` branch from `origin/main`.

## Workflow

- W0–W9 tasks in docs/agent/TASKS.md
- Push after every working step
- Keep PROGRESS.md current
- Never claim success without a green CI run ID or a measurement you ran
- APK production: push branch web/best → "APK shell" workflow runs → bash scripts/make-apk.sh → APK in ~/storage/downloads or /sdcard/Download