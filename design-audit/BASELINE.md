# Baseline

## Environment
- Repo: `/root/open-chess-hanbit`, branch `web/best`
- Platform: Android/headless shell (no GUI screenshot pipeline)

## Baseline checks (actual)
- `npx tsc -b --noEmit` — pass
- `npm run build` — pass (Vite production build)
- `node scripts/audit-lessons.mjs` — pass (16 lessons, 26 endgames, 332 traps; 0 errors)
- `node scripts/content-report.mjs` — pass (0 errors, 21281 checks)

## Product baseline (code-inspected)
- React/Vite/Capacitor app with HashRouter routes in `src/ui/routes.ts`.
- Design tokens in `src/index.css` (navy/indigo surfaces, cobalt accent, Sora/Manrope fonts, 44px tap target).
- Shared UI: `BoardShell`, `Panel`, `PageHeader`, `HubTabs`, `SetupLayout`.
- Features: play, puzzles, openings/courses, lessons, endgames, review/import, analysis, goals, profile/settings.

## Known baseline issues addressed
- Home duplicate continue copy / repeated due / redundant Today tab / GitHub promo.
- Courses horizontal overflow.
- Lesson page avatar/spotlight clutter.
- Opening puzzles wrong side/mismatch/404 packs.

## Unverified
- Real visual rendering, touch ergonomics on device, screen reader behavior, performance on low-end device.
