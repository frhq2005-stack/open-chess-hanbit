# Home / Today (home) — v2 deep pass

## Purpose
Resume learning and show daily actions.

## Files
- src/features/home/Home.tsx
- src/ui/HubTabs.tsx (shared)

## States
default, loading, due, empty, error (daily puzzle)

## Findings / severity
- High: duplicated continue subtitle/title when resume path existed. (fixed v1)
- Medium: repeated due count in continue badge and openings row. (fixed v1)
- Medium: redundant Home/Today tab overlap. (fixed v1)
- Medium: text-only top tabs lacked visual cues. (fixed v2)
- Medium: inconsistent icon treatment (knight character vs Phosphor icons). (fixed v2)
- Medium: goals/due showed misleading "0" while loading (status visibility). (fixed v2b)
- Medium: no direct Play affordance on Home (discoverability/Jakob). (fixed v2b)
- Low: decorative icons not marked aria-hidden. (fixed v2b)
- Low: daily puzzle failure stayed as skeleton forever. (fixed v2b)

## Rules/principles applied
- Nielsen: visibility of system status (loading skeletons, unavailable state), recognition over recall (icons+labels), consistency, aesthetic/minimalist.
- Norman: clear signifiers/affordances (chevrons, icon slots, CTA badge).
- Gestalt: similarity/proximity (consistent row structure/icon slots).
- Fitts/Hick/Jakob: large CTA, limited choices, familiar chess-app shortcuts.
- Accessibility/WCAG: aria-hidden decorative icons, text labels preserved, 44px+ targets via existing row/button classes.
- Mobile: no fixed widths, max-w container, scroll-safe tabs.
- Chess learning: routes to resume/review/puzzle/openings/play.

## Resources used
- Phosphor icons (`BookOpen`, `PuzzlePiece`, `Target`, `Crosshair`, `ClockCounterClockwise`, `CaretRight`, `Sword`).

## Changes
- Distinct resume subtitle.
- Removed redundant Today tab; renamed section to Daily plan.
- Added icons to Home HubTabs; decorative icons aria-hidden.
- Consistent Phosphor icon slots for daily plan rows (replaced text "♞").
- Continue CTA shows explicit due badge with icon or "Open"/loading skeleton.
- Goals/due loading no longer shows misleading zeros.
- Daily puzzle error shows "Unavailable" instead of infinite skeleton.
- Added Play quick row.

## Checklist results
- function: PASS
- hierarchy: PASS
- typography: PASS
- ia: PASS
- interaction: PASS
- cognitive_load: PASS
- accessibility: PASS (code inspection)
- responsive: PASS
- performance: PASS
- states: PASS (loading/empty/error/due handled)
- visual_navigation: PASS
- chess_learning: PASS
- design_consistency: PASS

## Tests
- `npx tsc -b --noEmit` — pass
- `npm run build` — pass

## Status
IMPLEMENTED (v2b deep pass)
