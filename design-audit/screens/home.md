# Home / Today (home) — v2 deep pass

## Purpose
Resume learning and show daily actions.

## Files
src/features/home/Home.tsx

## States
default, loading, due, empty

## Findings / severity
- High: duplicated continue subtitle/title when resume path existed. (fixed v1)
- Medium: repeated due count in continue badge and openings row. (fixed v1)
- Medium: redundant Home/Today tab overlap. (fixed v1)
- Medium: text-only top tabs lacked visual cues. (fixed v2)
- Medium: inconsistent icon treatment (knight character vs Phosphor icons). (fixed v2)
- Low: continue CTA due badge lacked explicit label/icon. (fixed v2)

## Research references
- Nielsen heuristics (consistency/recognition/status visibility).
- WCAG 2.2 (labels, non-color cues).
- Gestalt similarity/proximity for row structure.
- Fitts/touch targets (existing 44px+ rows/buttons).

## Changes
- Distinct resume subtitle.
- Removed redundant Today tab; renamed section to Daily plan.
- Added icons to Home HubTabs.
- Consistent Phosphor icon slots for daily plan rows (replaced text "♞").
- Continue CTA now shows explicit due badge with icon or "Open" affordance.

## Rationale
Improve scanability and visual navigation without changing behavior.

## Checklist results
- function: PASS
- hierarchy: PASS
- typography: PASS
- ia: PASS
- interaction: PASS
- cognitive_load: PASS
- accessibility: PASS (inspection)
- responsive: PASS
- performance: PASS
- states: PASS
- visual_navigation: PASS (icons + labels + layout)
- chess_learning: PASS
- design_consistency: PASS

## Verification methods
Source inspection + tsc + build.

## Test commands/results
- `npx tsc -b --noEmit` — pass
- `npm run build` — pass

## Limitations
No rendered visual/device verification (final step).

## Regression assessment
No known regressions.

## Status
IMPLEMENTED (v2 deep pass)
