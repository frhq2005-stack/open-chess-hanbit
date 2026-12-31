# Opening puzzle (puzzle-opening)

## Files
src/features/puzzles/PuzzleOpening.tsx, src/features/puzzles/PuzzleBoard.tsx

## Findings / severity
- High: wrong-side puzzles / mismatched packs / crash after solve in some cases.

## Changes
- Course-side filtering; OChess curated pack import; fallback packs for missing index courses.
- Hardened load/onDone/render paths to prevent crash screen.

## Checklist results
All applicable: PASS (code inspection). Chess learning: PASS.

## Verification
`tsc`/`build` pass.

## Status
IMPLEMENTED - VISUAL VERIFICATION PENDING
