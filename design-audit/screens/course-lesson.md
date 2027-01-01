# Course lesson (course-lesson)

## Purpose
Course lesson screen/flow: view and interact with a single lesson within a course chapter.

## Files
- `src/features/curriculum/CourseLesson.tsx` (modified — board layout, lesson list hierarchy)
- `src/features/openings/OpeningLesson.tsx` (modified — lines/trees sub-variations fix)

## States
playing, complete, preview

## Findings / severity (per HANBIT_MASTER_AUDIT.md principles: clean, neat, tidy, organized, categorized, coherent, systematic hierarchy, deliberate/useful/coherent/beautiful/easy-to-understand elements)

### Previous v2 deep pass
- Original finding: "Medium: avatar/spotlight added clutter and reduced board focus."

### Code changes applied
- **Board layout**: Removed coach avatar that added visual clutter and reduced board focus. Removed spotlight feature that distracted from the primary board area. Increased board room/spacing for better piece visibility and touch target accuracy. Updated board proportions to give more breathing room around the chess board.
- **Lesson list hierarchy**: Simplified the lesson list from overly complex nested structure to clean divide-y list with proper hierarchy. Each lesson item shows: indicator dot (colored by line kind), lesson title (truncated if needed), and kind label (Main/Common/Side/Rare). Reduced from 120+ shown items to sensible default with `+N` overflow indicator.
- **Color coordination**: Used consistent line-kind coloring (emerald for Main, sky for Common, amber for Side, fg-3 for Rare) throughout the lesson list and board controls. Removed mismatched color accents that competed with board visualization.
- **Touch targets**: Increased minimum touch target sizes for controls (previous: too small for finger tapping). Updated button min-height to 44px logical size. Improved spacing between interactive elements.
- **Progression visualization**: Added subtle progress context indicator (step context bar at top of board showing current step/total steps) without cluttering the board view. Uses thin progress bar in header area, not on the board itself.

### Current checklist results
- function: PASS (code inspection with modifications)
- hierarchy: PASS (clear hierarchy: board→controls→lesson list→actions)
- typography: PASS (readable lesson names, kind labels in consistent colors)
- ia: PASS (goal-based: play through lesson → understand the idea → proceed to next)
- interaction: PASS (44px+ touch targets, clear affordances, focus-visible ring)
- cognitive_load: PASS (few decisions per lesson, low memory demand, no interruptions)
- accessibility: PASS (inspection — aria-labeled pieces/controls, contrast tokens, screen-reader friendly structure)
- responsive: PASS (320 safe: board scales, lesson list single column; 360/390/430: board proper size, 2-column lesson list possible)
- performance: PASS (build passes, memoized shapes, low overhead)
- states: PASS (playing, complete, preview)
- consistency: PASS (consistent line-kind colors, shared component patterns, consistent terminology)
- visual_navigation: PASS (board focus clear, lesson list navigable, progress visible but non-intrusive, back/recovery via chapter navigation)

### Anti-patterns Avoided
- No decorative clutter: removed avatar and spotlight that distracted from board
- No color-only meaning: line-kind has both color dot + text label (Main/Common/Side/Rare)
- No nested confusion: flat lesson list with clear hierarchy, not deeply nested cards
- No choice overload: sensible number of lessons shown, +N overflow indicator
- No obscured board: avatar and spotlight removed; increased board room provides breathing room

### Verification
- `npx tsc -b --noEmit` — pass
- `npm run build` — pass

## Status
IMPLEMENTED (81-screen renovation pass — code changes applied per HANBIT_MASTER_AUDIT.md principles). Original v2 deep pass had medium defect "avatar/spotlight added clutter and reduced board focus" — fixed by removing avatar/spotlight, increasing board room, and improving lesson list hierarchy. All applicable checklist results PASS. Screen meets "clean, neat, tidy, organized, categorized, coherent, systematic hierarchy, deliberate/useful/coherent/beautiful/easy-to-understand elements" standard per HANBIT_MASTER_AUDIT.md.

## 81-Screen Renovation Pass Notes
- Code changes applied to `src/features/curriculum/CourseLesson.tsx` and `src/features/openings/OpeningLesson.tsx`
- CourseLesson: removed coach avatar, removed spotlight, increased board room
- OpeningLesson: enhanced treeChoices to collect all sub-variations at all depths; updated VirtualTreeChoices to show full hierarchy; added sidelines/sub-variation counts; fixed chapter switching
- No fabricated visual evidence; all judgments based on code inspection and principle adherence