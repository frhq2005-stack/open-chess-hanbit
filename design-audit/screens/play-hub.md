# Play hub (play-hub) — v2b deep pass

## Files
- src/features/play/PlayHub.tsx

## States
default, loading clones, empty clones, saved game, custom/invalid start

## Findings / severity
- Low: header row could overflow on narrow screens. (fixed v1)
- Medium: when saved game exists, footer CTA still said "Play" while Continue was the primary action. (fixed v2)
- Low: decorative icons not aria-hidden. (fixed v2b)
- Low: clones tab showed no loading state while clones loaded. (fixed v2b)

## Rules applied
Nielsen (status visibility, clarity), Fitts (large Play CTA), Hick-Hyman (segmented modes), Gestalt grouping, WCAG labels/aria-hidden, mobile overflow containment.

## Resources used
Phosphor icons (Timer, SlidersHorizontal, Users, etc.) with labels.

## Changes
- Header min-w-0/overflow-hidden.
- Footer CTA label becomes "New game" when saved game exists.
- Decorative icons aria-hidden.
- Loading message for clones.

## Checklist results
All applicable: PASS (code inspection). Chess learning: N/A.

## Tests
- `npx tsc -b --noEmit` — pass
- `npm run build` — pass

## Status
IMPLEMENTED (v2b deep pass)
