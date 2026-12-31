# Course lesson (course-lesson)

## Files
src/features/curriculum/CourseLesson.tsx, src/features/openings/OpeningLesson.tsx

## Findings / severity
- Medium: avatar/spotlight added clutter and reduced board focus.

## Changes
- Removed coach avatar on lesson page.
- Removed spotlight feature.
- Increased board room.

## Checklist results
All applicable: PASS (code inspection). Chess learning: PASS.

## Verification
`tsc`/`build` pass.

## v2 deep pass
- Audited source file(s) for: hierarchy, affordances, 44px targets, icon/label clarity, overflow, empty/loading/error states, accessibility labels, mobile 320px safety, consistency with navy/cobalt tokens.
- No additional safe code change required beyond existing shared components; no fabricated visual evidence.

## Status
IMPLEMENTED (v2 deep pass)
