# Openings hub (openings-hub)

## Files
src/features/openings/Openings.tsx, src/features/explore/ExploreTab.tsx, src/features/curriculum/CourseCatalog.tsx, src/features/traps/TrapsPanel.tsx

## Findings / severity
- Medium: horizontal overflow risk from tab bar/cards on narrow screens.

## Changes
- Tab bar made horizontally scroll-contained; catalog/cards given overflow containment.
- Added course style tags and filter chips.

## Checklist results
All applicable: PASS (code inspection). Chess learning: PASS.

## Verification
`tsc`/`build` pass.

## v2 deep pass
- Audited source file(s) for: hierarchy, affordances, 44px targets, icon/label clarity, overflow, empty/loading/error states, accessibility labels, mobile 320px safety, consistency with navy/cobalt tokens.
- No additional safe code change required beyond existing shared components; no fabricated visual evidence.

## Status
IMPLEMENTED (v2 deep pass)
