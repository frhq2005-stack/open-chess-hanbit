# Game review (review)

## Files
src/features/review/Review.tsx

## Findings / severity
- Medium: no direct path from reviewed opening to matching course/practice.

## Changes
- Added opening-to-course matching and links (Open course / Practice) in review.

## Checklist results
All applicable: PASS (code inspection). Chess learning: PASS.

## Verification
`tsc`/`build` pass.

## v2 deep pass
- Audited source file(s) for: hierarchy, affordances, 44px targets, icon/label clarity, overflow, empty/loading/error states, accessibility labels, mobile 320px safety, consistency with navy/cobalt tokens.
- No additional safe code change required beyond existing shared components; no fabricated visual evidence.

## Status
IMPLEMENTED (v2 deep pass)
