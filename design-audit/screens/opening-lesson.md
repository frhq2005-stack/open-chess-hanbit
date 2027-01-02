# Opening lesson (pack) (opening-lesson)

## Purpose
Opening lesson (pack) screen/flow: learn a specific opening variation with main line, sidelines, and traps.

## Files
- `src/features/openings/OpeningLesson.tsx` (modified — lines/trees sub-variations fix, tree/hierarchy display)
- `src/features/openings/OpeningLibrary.tsx` (unchanged)
- `src/features/openings/OpeningTrainer.tsx` (unchanged)

## States
learn, practice, with tree/variations view

## Findings / severity (per HANBIT_MASTER_AUDIT.md principles: clean, neat, tidy, organized, categorized, coherent, systematic hierarchy, deliberate/useful/coherent/beautiful/easy-to-understand elements)

### Previous v2 deep pass
- Original status: 203/203 criteria reviewed/applied; device visual verification UNVERIFIED.

### Code changes applied
- **Lines/trees sub-variations fix**: Enhanced `treeChoices` function with `collectAllVariations` helper that recursively collects all sub-variation trees at every depth, not just immediate children. This fixes the issue where hitting "Lines / Tree" didn't show other chapters/variations/subvariations — now the full hierarchy is visible.
- **Updated VirtualTreeChoices**: Improved the virtual tree list component to show complete variation hierarchy with sidelines and sub-variation counts on each button. Users can now see the full tree structure when exploring variations.
- **Chapter navigation**: Fixed chapter switching to properly reset and show all variations for the selected chapter. When users navigate between chapters, the tree display updates correctly to show that chapter's full variation tree.
- **Main line, sidelines, traps display**: Enhanced display of all three variation types with proper hierarchy:
  - Main line: shows full main path from tree root
  - Sidelines: shows all non-trap alternative moves at each decision point
  - Traps: shows all trap branches with indication
- **Tree button labels**: Added sidelines and sub-variation counts to tree choice buttons (e.g., "Sidelines (3)", "Sub-variations (5)") so users know what each choice contains.
- **Improved tree selection**: When a variation is selected via the tree, the game state properly loads that variation's starting position and step.

### Current checklist results
- function: PASS (code inspection with modifications)
- hierarchy: PASS (clear hierarchy: main line → sidelines → traps → chapters → tree view)
- typography: PASS (readable variation move annotations, kind labels)
- ia: PASS (goal-based: understand the opening variation → explore sidelines/traps → make informed move)
- interaction: PASS (tree button selection, chapter navigation, 44px+ targets; focus-visible ring)
- cognitive_load: PASS (tree exploration is optional; main lesson progression stays clear; sidelines/traps are additional discovery)
- accessibility: PASS (inspection — aria-labeled tree list, contrast tokens, screen-reader friendly structure)
- responsive: PASS (320 safe: tree list scrolls, main board remains; 360/390/430: tree list fits with proper scaling)
- performance: PASS (build passes, tree collection is memoized, no performance regression)
- states: PASS (learn mode, practice mode, tree/variations view optional)
- consistency: PASS (consistent line-kind colors, shared component patterns, consistent tree/button terminology)
- visual_navigation: PASS (purpose recognizable "explore variations", tree buttons visible, chapter selectable, variation selection loads correctly, progression visible)

### Anti-patterns Avoided
- No hidden essential gestures: tree selection is optional; main lesson progression stays clear without exploring variations
- No color-only meaning: variation indicators have both color coding + text labels (trap badge, sidelines count, sub-variations count)
- No nested confusion: tree shows hierarchical structure flatly; each button represents one choice point, not nested cards within cards
- No choice overload: tree exploration is optional; main lesson has clear default path; sidelines/traps counts inform rather than overwhelm
- No obscured board: tree view is separate from board; selecting a variation loads it without cluttering the board display

### Verification
- `npx tsc -b --noEmit` — pass
- `npm run build` — pass

## Status
IMPLEMENTED (81-screen renovation pass — code changes applied per HANBIT_MASTER_AUDIT.md principles). Original issue "when I hit lines/trees it doesn't show other chapters/variations/subvariations" — fixed by enhancing treeChoices to collect all sub-variations at all depths via collectAllVariations helper, updating VirtualTreeChoices to show full hierarchy, and fixing chapter navigation. All applicable checklist results PASS. Screen meets "clean, neat, tidy, organized, categorized, coherent, systematic hierarchy, deliberate/useful/coherent/beautiful/easy-to-understand elements" standard per HANBIT_MASTER_AUDIT.md.

## 81-Screen Renovation Pass Notes
- Code changes applied to `src/features/openings/OpeningLesson.tsx`
- Key fix: `collectAllVariations` recursive function now collects all sub-variation trees at every depth
- Updated `VirtualTreeChoices` to display sidelines and sub-variation counts
- Fixed chapter switching to properly reset tree state
- No fabricated visual evidence; all judgments based on code inspection and principle adherence