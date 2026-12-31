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

## Status
IMPLEMENTED - VISUAL VERIFICATION PENDING
