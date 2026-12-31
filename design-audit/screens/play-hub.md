# Play hub (play-hub) — v2 deep pass

## Files
src/features/play/PlayHub.tsx

## Findings / severity
- Low: header row could overflow on narrow screens. (fixed v1)
- Medium: when saved game exists, footer CTA still said "Play" while Continue was the primary action (hierarchy/clarity). (fixed v2)

## Changes
- Header min-w-0/overflow-hidden.
- Footer CTA label becomes "New game" when a saved game exists; Continue remains primary in saved-game card.

## Checklist results
All applicable: PASS. Chess learning: N/A.

## Tests
- `npx tsc -b --noEmit` — pass
- `npm run build` — pass

## Status
IMPLEMENTED (v2 deep pass)
