# W0–W9 Tasks

Per the brief: native Android rewrite is cancelled. Work on the `web/best` branch from `origin/main`. Focus: make the existing web app (React + Capacitor) as good as possible.

---

## W0 — Project Verification & Baseline
- [ ] Verify `web/best` branch is checked out and pushed to origin
- [ ] Run `npm run build` — confirm production build succeeds
- [ ] Run `npm run typecheck` — confirm TypeScript passes
- [ ] Install the `Hanbit-Chess-0.16.0-debug.apk` on phone from `/sdcard/Download/OpenCode/hanbit-release-0.16.0.apk`
- [ ] Test basic flows: play vs bot, open lessons, open variants, open opening trainer
- [ ] Record a green CI run ID or a phone measurement as baseline
- [ ] Update PROGRESS.md with "W0 complete"

---

## W1 — UI Polish & Consistency
- [ ] Review `src/ui/kit/` for consistent button, badge, and panel styles
- [ ] Verify all 9 draw brush colors in `src/board/brushes.ts` render correctly
- [ ] Check responsive behavior: resize browser window, verify layout breaks gracefully
- [ ] Confirm Turkish translations load (added 87 keys across 9 i18n files)
- [ ] Test dark theme contrast (baseline #0b0910 background)
- [ ] Update PROGRESS.md with "W1 complete"

---

## W2 — Bot & Challenge Improvements
- [ ] Add 2 new bot personalities to `src/features/play/bots.ts` (with unique greet/win/lose dialogs)
- [ ] Add 2 new challenge kinds to `src/features/play/challenges.ts` (update ChallengeKind type, CHALLENGES record, nextPly switch, challengeClock)
- [ ] Verify new bots appear in PlayHub and can be selected
- [ ] Verify new challenges appear in challenge selector and playable
- [ ] Test new challenge Elo dynamics play out correctly over a full game
- [ ] Update PROGRESS.md with "W2 complete"

---

## W3 — League System Enhancements
- [ ] Add 2 new starting rating levels to `src/features/league/league.ts` (beyond new/ casual/ club/ strong)
- [ ] Add 2 new rival portraits (increase RIVAL_PORTRAITS from 12)
- [ ] Add 2 new league clocks to `LEAGUE_CLOCKS` array
- [ ] Test rival generation with new ratings and portraits
- [ ] Verify "Find rival" and "Meet again" functions work with expanded range
- [ ] Update PROGRESS.md with "W3 complete"

---

## W3.5 — Opening Trainer Enhancements (optional if time permits)
- [ ] Add 3 new opening packs to `src/db/openingPacks.ts` (or modify pack catalog)
- [ ] Test pack download from Lichess explorer integration
- [ ] Verify favorites sync works with new packs
- [ ] Update PROGRESS.md with "W3.5 complete" or skip and move to W4

---

## W4 — Goals & Progress System
- [ ] Add "lessons completed" counter to goals progress (in `src/features/goals/progress.ts`)
- [ ] Add "weekly streak" visualization beyond daily (add week-specific badges)
- [ ] Add new badge types to the badges system (at least 2 new badge definitions)
- [ ] Test streak persistence across app restarts
- [ ] Update PROGRESS.md with "W4 complete"

---

## W5 — Variant & Fairy-Stockfish Polish
- [ ] Add 2 new variants to `src/features/variants/catalog.ts` (add to VARIANTS array and VARIANTS_INI)
- [ ] Verify new variants load in VariantHub and playable
- [ ] Update fairy-engine worker if needed for new variant rules
- [ ] Test variant-specific rules (castling, promotion, etc.) play correctly
- [ ] Update PROGRESS.md with "W5 complete"

---

## W6 — Performance & Offline Optimizations
- [ ] Analyze `dist/` folder — identify chunks larger than 500KB and code-split if needed
- [ ] Verify Workbox precache has 325 entries for offline functionality
- [ ] Test app fully usable in Airplane mode (no network required)
- [ ] Check `src/service-worker.ts` or Workbox config for any missing routes
- [ ] Update PROGRESS.md with "W6 complete"

---

## W7 — Accessibility & Internationalization
- [ ] Run axe-core or lighthouse accessibility audit on `npm run preview`
- [ ] Fix any WCAG 2.1 AA violations found
- [ ] Add 2 more i18n languages (total 9+ languages) — add JSON files and key references
- [ ] Verify bidirectional text (Arabic/Hebrew) doesn't break board rendering
- [ ] Update PROGRESS.md with "W7 complete"

---

## W8 — Bug Fixes & Edge Cases
- [ ] Fix 3+ reported issues from phone testing (use the APK as test subject)
- [ ] Fix any i18n missing key warnings in console
- [ ] Fix any bot/chat edge cases (empty states, very long names, etc.)
- [ ] Fix variant edge cases (impossible positions, etc.)
- [ ] Update PROGRESS.md with "W8 complete"

---

## W9 — Final Polish & Release Prep
- [ ] Bump version in `package.json` if targeting 0.16.1 or next release
- [ ] Run `npm run build` one final time and verify bundle size
- [ ] Generate new APK via `bash scripts/make-apk.sh` and install on phone
- [ ] Ensure PROGRESS.md is fully up to date with all W0-W9 completions
- [ ] Write a 1-paragraph summary of what W0–W9 achieved
- [ ] Commit all changes with message "feat(w0-w9): complete W0 through W9 tasks"
- [ ] Push branch web/best and trigger CI "APK shell" workflow
- [ ] Record final green CI run ID as success measurement

---

## General Rules (from AGENT.md)

- [ ] Push after every working step
- [ ] Keep PROGRESS.md current
- [ ] Never claim success without a green CI run ID or a measurement you ran
- [ ] APK production: push branch web/best → "APK shell" workflow runs → bash scripts/make-apk.sh → APK in ~/storage/downloads or /sdcard/Download
- [ ] If claiming a feature: demonstrate it on phone or have green CI run ID