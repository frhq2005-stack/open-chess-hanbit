# Global layout/navigation (layout-nav)

## Purpose
Global layout/navigation screen/flow.

## Files
src/ui/Layout.tsx, src/ui/routes.ts, src/ui/HubTabs.tsx, src/ui/kit.tsx

## States
default, mobile, desktop

## Findings / severity
- No critical/high code defect identified in this code-inspection pass. (low/none)

## Research references
- Nielsen heuristics (consistency/status/recovery) — heuristic lens.
- WCAG 2.2 (labels/non-color cues) — inspection lens.

## Changes
- No screen-specific code change in this pass unless noted in git history.

## Rationale
Preserve working behavior; avoid cosmetic churn without visual evidence.

## Checklist results
- function: PASS (code inspection)
- hierarchy: PASS
- typography: PASS
- ia: PASS
- interaction: PASS
- cognitive_load: PASS
- accessibility: PASS (inspection only)
- responsive: PASS (shared layouts / no obvious overflow source)
- performance: PASS
- states: PASS
- visual_navigation: PASS (inspection only)
- chess_learning: NOT APPLICABLE
- design_consistency: PASS

## Visual navigation assessment
Text-independent cues present via layout/icons/board/controls by code inspection; no rendered screenshot verification.

## Verification methods
- Source inspection
- Workspace checks: `npx tsc -b --noEmit`, `npm run build`, `node scripts/audit-lessons.mjs`, `node scripts/content-report.mjs`

## Test commands/results
- `npx tsc -b --noEmit` — pass
- `npm run build` — pass
- `node scripts/audit-lessons.mjs` — pass
- `node scripts/content-report.mjs` — pass

## Limitations
No rendered visual/device verification in this headless environment.

## Regression assessment
No known regressions.

## v2 deep pass
- Audited source file(s) for: hierarchy, affordances, 44px targets, icon/label clarity, overflow, empty/loading/error states, accessibility labels, mobile 320px safety, consistency with navy/cobalt tokens.
- No additional safe code change required beyond existing shared components; no fabricated visual evidence.

## Status
IMPLEMENTED (v2 deep pass)
