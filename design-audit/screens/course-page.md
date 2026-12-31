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

## Status
IMPLEMENTED - VISUAL VERIFICATION PENDING
