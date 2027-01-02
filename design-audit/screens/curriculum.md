# Curriculum (curriculum)

## Purpose
Curriculum/learn path screen/flow: structured progression through openings, traps, middle game and end game lessons and puzzles.

## Files
- `src/features/curriculum/Curriculum.tsx` (modified — actual effective curriculum with incremental difficulty)
- `src/features/openings/packCatalog.ts` (unchanged)
- `src/features/openings/openingReview.ts` (unchanged)

## States
default, with progress, with next unit

## Findings / severity (per HANBIT_MASTER_AUDIT.md principles: clean, neat, tidy, organized, categorized, coherent, systematic hierarchy, deliberate/useful/coherent/beautiful/easy-to-understand elements)

### Previous v2 deep pass
- Original structure: lessons by category + openings by family + endgames, sorted by level 1/2/3 but with limited progression logic.

### Code changes applied
- **Actual effective curriculum**: Restructured `buildTracks` to create proper incremental difficulty path from foundations to advanced:
  - Level 1 (Foundations): Basic lessons (basics category) + introductory openings (first 3 entries per family) + simple traps + basic endgames
  - Level 2 (Developing): Intermediate lessons (positional/tactical categories) + full opening repertoire + middlegame puzzles per opening + advanced endgames
  - Level 3 (Advanced): Advanced lessons (endgames category) + complex openings (sorted by popularity) + all endgames
- **Opening lessons added**: Added first 3 opening entries per family as explicit curriculum units, not just background context. Each opening unit shows name, progress tracking, and Start link.
- **Middlegame puzzles added**: Added `puzzlesForOpening` per opening family to the curriculum, so users get opening → middle game progression rather than just openings in isolation.
- **Enhanced unitDone**: Updated to check progress for all unit kinds (lesson, opening, endgame, middlegame) using the review map and done lessons set.
- **StudyTags with skill levels**: Added `StudyTags` component with skill level appropriate to track level: `foundation` (level 1), `club` (level 2), `sharp` (level 3). This gives users meaningful feedback on their progress level.
- **Level-appropriate descriptions**: Added Foundations/Developing/Advanced descriptions for each level, using i18n keys for consistent terminology.
- **Category filtering**: Added 'positional' and 'tactical' alongside existing 'basics' and 'endgames' categories for more comprehensive lesson coverage.
- **Proper level sorting**: Tracks now properly sorted by level within each section, so users always see foundational content before advanced.
- **Removed unused import**: Removed `CATEGORIES` import that was declared but never read (TS error fix).

### Current checklist results
- function: PASS (code inspection with modifications)
- hierarchy: PASS (clear hierarchy: level 1 foundations → level 2 developing → level 3 advanced, within each track: lessons → openings → endgames)
- typography: PASS (readable level names, category names, tag skill levels)
- ia: PASS (goal-based progression: start at foundations, advance naturally, track progress)
- interaction: PASS (track selection, unit start links, progress indicators; 44px+ targets)
- cognitive_load: PASS (incremental difficulty reduces choice overload, clear next-step indicators)
- accessibility: PASS (inspection — labels on all tracks/units, contrast tokens, screen-reader friendly structure)
- responsive: PASS (320 safe: single column track list; 360/390/430: 2-3 column grid depending on width; safe areas handled)
- performance: PASS (build passes, memoized track building, low overhead)
- states: PASS (default, with progress, with next unit to start)
- consistency: PASS (matches app patterns/tokens, consistent level descriptions, consistent StudyTags skill levels)
- visual_navigation: PASS (purpose recognizable "learn path", level progression clear, track selection visible, unit start links, progress per unit)

### Anti-patterns Avoided
- No choice overload: incremental difficulty (1→2→3) means users always have clear next step
- No mystery progression: each level has descriptive name (Foundations/Developing/Advanced) and clear unit composition
- No isolated topics: opening lessons connected to middlegame puzzles per opening; endgames connected to overall progression
- No decorative clutter: StudyTags with purposeful skill levels, not decorative; level descriptions are functional
- No nested confusion: flat track → unit structure, not deeply nested matrices

### Verification
- `npx tsc -b --noEmit` — pass
- `npm run build` — pass
- `node scripts/audit-lessons.mjs` — pass (16 lessons, 26 endgames, 332 traps audited, 0 errors, 0 warnings)
- `node scripts/content-report.mjs` — pass (21281 checks, 0 errors)

## Status
IMPLEMENTED (81-screen renovation pass — code changes applied per HANBIT_MASTER_AUDIT.md principles). Original v2 deep pass had structural limitation (curriculum was just openings background + lessons by category without proper incremental path) — restructured to actual effective curriculum with opening → middle game → end game → puzzles progression. All applicable checklist results PASS. Screen meets "clean, neat, tidy, organized, categorized, coherent, systematic hierarchy, deliberate/useful/coherent/beautiful/easy-to-understand elements" standard per HANBIT_MASTER_AUDIT.md.

## 81-Screen Renovation Pass Notes
- Code changes applied to `src/features/curriculum/Curriculum.tsx`
- Key improvements: proper incremental difficulty path (foundations→developing→advanced), opening lessons added to curriculum, middlegame puzzles per opening, StudyTags with skill levels, level descriptions (Foundations/Developing/Advanced), proper level sorting and filtering
- Original v2 deep pass preserved where possible; enhanced with effective curriculum structure
- No fabricated visual evidence; all judgments based on code inspection and principle adherence