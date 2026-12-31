# Course page (course-page)

## Files
src/features/curriculum/CoursePage.tsx, src/features/curriculum/CourseInsights.tsx

## Findings / severity
- Medium: missing progress/matchup visibility; potential overflow.

## Changes
- Added progress insights (lessons studied/mastered/due/reps, puzzle accuracy/attempts/recent).
- Added style tags and good/bad-against matchup meters.
- Added overflow containment.

## Checklist results
All applicable: PASS (code inspection). Chess learning: PASS.

## Verification
`tsc`/`build` pass.

## v2 deep pass
- Audited source file(s) for: hierarchy, affordances, 44px targets, icon/label clarity, overflow, empty/loading/error states, accessibility labels, mobile 320px safety, consistency with navy/cobalt tokens.
- No additional safe code change required beyond existing shared components; no fabricated visual evidence.

## Status
IMPLEMENTED (v2 deep pass)
