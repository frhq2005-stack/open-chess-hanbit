# HANBIT — Master design engineering and usability protocol

## 1. Mission and priorities
Conduct an exhaustive, resumable audit and implementation of every user-facing screen, route, modal, component and significant state. Improve actual task completion, learning, information architecture, accessibility, visual communication and performance, not merely appearance. Prioritize correctness, usability/accessibility, learning effectiveness, IA, reliability/performance, visual communication, consistency and aesthetics in that order. Preserve effective designs; choose the smallest coherent change that solves observed problems. Never invent evidence, remove functionality for cosmetic reasons or substitute reports for implementation.

## 2. Current identity (authoritative)
The supplied Hanbit screenshot and current source supersede all obsolete Obsidian, black/deep-purple instructions. Preserve deep navy backgrounds, muted indigo surfaces, cobalt-blue primary actions, lavender-gray secondary text/icons, near-white text, selective warm yellow semantic accents, rounded tactile controls, pronounced purposeful button depth and bold approachable typography. Extract exact tokens and fonts from source; screenshot colors are approximate. Refine rather than freeze the reference. Study Duolingo, Brilliant and Mimo for tactile learning interactions, not wholesale imitation. Use depth to indicate pressability, with coherent resting/pressed/focused/selected/disabled/loading states; avoid raised static panels. Use blue for primary actions/selection, consistent semantic status colors with redundant non-color cues. Avoid excessive gradients, glow, borders, nesting, generic dashboards and decorative clutter. Consolidate semantic tokens for surfaces, text, accents, states, spacing, type, icons, radii, elevation, touch targets and motion. Maintain a coherent icon family and chess-specific symbols. Preserve the existing font if suitable.

Inspect the reference home screen specifically: duplicated Continue text, repeated 56-due information, possible Home/Today navigation overlap, text-only top tabs, inconsistent icon treatment, competing button borders and GitHub promotion. Investigate actual behavior before changing; replace duplicate copy with meaningful lesson context, consolidate redundant destinations only if truly redundant, consider moving promotion to About. Do not fill whitespace for its own sake.

## 3. Research protocol and resource library
Create `design-audit/research/` with RESOURCE_INDEX.md, EVIDENCE_REGISTER.md, DESIGN_RULEBOOK.md, PATTERN_LIBRARY.md, ANTI_PATTERNS.md, VISUAL_LANGUAGE.md, ICON_REGISTRY.md, ASSET_LICENSES.md and SCREEN_CHECKLISTS.md. Keep concise, reusable, source-linked records. Prioritize applicable standards, peer-reviewed evidence and systematic reviews, established usability research, official platform guidance, documented systems, real implementations, practitioner guidance, community tips and visual inspiration in that order. Verify URLs, source claims, relevance, licensing and accessibility before use; these links are starting points, not a guarantee of current availability or quality. Never bypass paywalls or access restrictions. Fetch selectively, avoid cloning everything. Record source URL, finding, evidence type/strength, limitations, applicability, concrete rule and verification method. Distinguish research from convention and taste. Research must produce actionable changes, not consume the entire execution budget.

### Standards and research
- https://www.w3.org/TR/WCAG22/ — accessibility
- https://www.nngroup.com/articles/ — usability, IA, navigation, cognition
- https://www.nngroup.com/articles/ten-usability-heuristics/
- https://www.nngroup.com/articles/principles-visual-design/
- https://www.nngroup.com/articles/how-to-test-digital-icons/
- https://m3.material.io/ — mobile interaction
- https://developer.apple.com/design/human-interface-guidelines/
- ISO 9241-110 interaction principles (consult accessible official summaries)
- https://lawsofux.com/ — discovery of psychology-informed principles; verify original evidence
- https://principles.design/
- https://www.checklist.design/
- https://baymard.com/blog — search/filter/forms; evaluate transfer from commerce
- https://goodui.org/ — experiments; assess context
- https://www.smashingmagazine.com/
- https://uxmovement.com/
- https://www.refactoringui.com/
- https://growth.design/case-studies
- https://humanebydesign.com/
- https://inclusive-components.design/

### GitHub discovery directories
- https://github.com/gztchan/awesome-design
- https://github.com/nhnam/awesome-ui
- https://github.com/brandonhimpfen/awesome-ux
- https://github.com/alexpate/awesome-design-systems
- https://github.com/klaufel/awesome-design-systems
- https://github.com/noobnooc/awesome-design-dev
- https://github.com/oscarotero/awesome-design
These are curated directories, not validated scientific evidence.

### Inspiration and patterns
https://mobbin.com/ ; https://pageflows.com/ ; https://screenlane.com/ ; https://refero.design/ ; https://uigarage.net/ ; https://component.gallery/ ; https://dribbble.com/ ; https://www.behance.net/ . Study accessible examples from Duolingo, Brilliant, Mimo, Lichess, Chess.com, Chessable, OChess, Anki, Linear and Headspace. Extract task patterns and tradeoffs, not proprietary assets or complete screens. Inspiration does not establish usability.

### Icons, assets and fonts
- https://github.com/lucide-icons/lucide
- https://github.com/phosphor-icons/core (candidate, not mandatory)
- https://github.com/tabler/tabler-icons
- https://github.com/iconoir/iconoir
- https://github.com/Remix-Design/RemixIcon
- https://github.com/google/material-design-icons
- https://github.com/iconify/iconify
- https://game-icons.net/
- https://undraw.co/illustrations ; https://www.opendoodles.com/
- https://github.com/google/fonts ; https://github.com/fontsource/fontsource
- https://github.com/rsms/inter ; https://github.com/sharanda/manrope ; https://github.com/tokotype/PlusJakartaSans
Prefer existing suitable assets, one coherent icon family, local lightweight SVG where appropriate. Record semantic purpose, source/license, weight, size, variants, accessible name, usage and comprehension evidence. Verify attribution and license compatibility; do not introduce dependencies without need.

### Engineering and testing
https://fluent2.microsoft.design/ ; https://carbondesignsystem.com/ ; https://github.com/radix-ui/primitives ; https://github.com/argyleink/open-props ; https://github.com/storybookjs/storybook ; https://github.com/dequelabs/axe-core ; https://github.com/microsoft/playwright ; https://github.com/GoogleChrome/lighthouse ; https://web.dev/ . Choose tools appropriate to actual stack; web tools are not universal native-app testers.

### Chess and learning science
https://github.com/lichess-org/lila ; https://github.com/lichess-org/chessground ; https://github.com/lichess-org/mobile ; https://github.com/jhlywa/chess.js ; https://github.com/ankitects/anki ; https://github.com/open-spaced-repetition ; https://www.learningscientists.org/ ; https://www.retrievalpractice.org/ ; https://www.nature.com/articles/s44159-022-00089-1 ; https://educationendowmentfoundation.org.uk/education-evidence . Verify licenses before code reuse, particularly GPL components. Study board interaction, repertoire organization, retrieval, spacing and corrective feedback. Do not assume educational research transfers unchanged to chess.

### Principles to operationalize
Nielsen heuristics; Norman affordances/signifiers, natural mapping, feedback/feedforward; Gestalt proximity, similarity, continuity and common region; Fitts, Hick-Hyman and Jakob principles; recognition over recall; cognitive load, working memory, serial position, progressive disclosure, aesthetic-usability effect, multimedia learning. Treat laws as contextual heuristics, not universal guarantees. Research typography, optical alignment, spacing/rhythm, color, contrast, composition, density, wayfinding, icon interpretation, mobile ergonomics, navigation, search, filters, microinteractions, offline design and measured performance. For each recurring pattern record problem, alternatives, examples, tradeoffs, accessibility, cost and recommended solution. Maintain anti-patterns: mystery-meat navigation, false affordances, redundant routes, weak information scent, nested cards, inconsistent controls, hidden actions, unnecessary dialogs, color-only states, misleading mastery, excessive gamification, poor error/empty states. Fix shared causes rather than repeatedly patching symptoms.

## 4. Reconnaissance and baseline
Inspect architecture, route declarations and conditional rendering, shared/screen components, styles, tokens, fonts, icons, state/persistence, board/engine, schemas, download manager, courses, puzzles, endgames, analysis, progress, FSRS and tests. Determine actual implementation status. Run baseline build/lint/typecheck/tests where available; separate pre-existing failures from regressions. Render representative interfaces; capture screenshots, navigation journeys, accessibility and performance baseline. Preserve user data; use version-control checkpoints. Do not claim unavailable measurements.

## 5. Exhaustive inventory
Create `screen_inventory.json` as array of objects with unique `id`, `screen`, `files` (source paths), `states` (applicable states), and optional routes, tasks, dependencies. Discover primary/secondary tabs, nested routes, detail pages, onboarding, settings, modals, drawers, bottom sheets, menus, popovers, search/filter, board modes, downloads, confirmations and recovery interfaces. Cover initial/loading/empty/populated/selected/disabled/error/offline/downloading/interrupted/completed/first-time/returning/keyboard/long-content states. Cross-check static route and conditional-rendering discovery with actual navigation. Inventory significant states as separate tasks if they need independent work. Reconcile new/retired interfaces before final review; use sync, not silent deletion. Audit global foundations early, then screens; reopen affected tasks when shared changes invalidate prior verification.

## 6. Mandatory audit criteria
For each criterion record pass or justified not-applicable, actual observations and evidence. Function, visual navigation and design consistency cannot be skipped.
- function: clear purpose, primary action, subordinate actions, discoverability, predictable outcomes, reversibility and recovery.
- hierarchy: reading order, scale, contrast, alignment, grouping, density, whitespace; avoid equal emphasis.
- typography: font/weight/size/line height/spacing, wrapping, truncation, readable secondary text, numeric alignment and chess notation.
- ia: categorization, labels, sorting/filtering, search, information scent, depth, relationships, progressive disclosure; organize by user goals, not database tables.
- interaction: touch targets, one-handed reach, gestures, selection, feedback, focus, error prevention, back behavior and state preservation. No essential hidden gestures.
- cognitive_load: reduce decisions, steps, memory demands, redundant copy, interruptions and choice overload without hiding useful features.
- accessibility: applicable WCAG 2.2 AA and platform guidance; text/non-text contrast, accessible names, screen reader, focus, scaling, reduced motion, color vision, keyboard where relevant. Aim for comfortable 44–48 logical-unit targets where practical; distinguish platform recommendations from WCAG minimums.
- responsive: test 320/360/390/430 logical-pixel widths and tablets/orientation if supported; safe areas, keyboard, scrolling, board size, long labels and large text. Do not indiscriminately shrink fonts.
- performance: measure startup, rendering, search latency, memory and expensive work where possible; use indexing, lazy loading, virtualization, caching or memoization only when justified. Prioritize low-end Android and offline use.
- states: loading, empty, missing/partial/corrupt data, offline, network failure, invalid input, interrupted download, completion; meaningful recovery.
- visual_navigation: mandatory section 7.
- chess_learning: mandatory section 8 where applicable.
- design_consistency: current visual identity, tokens, shared components, consistent terminology and interactions.

## 7. Language-independent visual usability
A chess-literate user unfamiliar with interface language should be able to recognize major destinations and complete familiar navigation tasks through visual structure, symbols, previews, board imagery, natural mapping, consistent control placement, signifiers, selection, progress and feedback. Retain production labels, accessible names and localization; never rely on color alone, ambiguous icon-only controls or assumed universal icon comprehension. Complex explanations and consequential confirmations may require language. Test comprehension of actions, not merely icon recognition.

For each screen render before/after and temporary text-masked views preserving geometry, icons, board, chess notation, shapes, selection and progress. Do not change production labels. Inspect and perform representative tasks using visual cues. Record category, task, cues, observed evidence and pass/fail or justified NA for: purpose, primary_action, navigation, affordance, orientation, feedback, recovery, back. Essential purpose/action/navigation must pass. Correct failures and repeat. Preserve screenshots or recordings and logs. Agent inspection is a heuristic proxy, not human usability research; document that limitation. Test full journeys in final review. If rendering is unavailable, report blocked; do not invent evidence or mark complete.

## 8. Chess-specific learning and interaction
Use retrieval practice, spacing, worked examples, faded guidance, interleaving, deliberate practice, corrective feedback, progressive difficulty and transfer where appropriate. Avoid activity-based fake mastery.
- Board: prominent responsive board, comfortable piece interaction, orientation, coordinates, legal moves, turn/last-move indicators, clear arrows/highlights, predictable navigation, no obscuring annotations.
- Courses: preserve hierarchy, mainlines/variations/subvariations, independent Elo curricula, transpositions, popularity metadata and on-demand content. Make large catalogs searchable and progressively disclosed. Explain intentions, plans and consequences where reliable content exists; never fabricate explanations.
- Position Explorer: preserve or improve board-based exact sequence and position search, continuations, transpositions, hierarchy, Elo filters and chapter navigation at matching position. Keep board context through download/back navigation; use independent indexed search, not full catalog downloads. Do not invent statistics or associations. If not implemented, document as feature gap rather than silently claiming it exists.
- Puzzles: clear turn/challenge, initiating move, correct/incorrect feedback, hints, solution progression, review. Distinguish opening-associated from opening-phase puzzles and puzzle rating from course Elo. Preserve verified associations. Demonstrate relevant opponent response where validated.
- Endgames: preserve techniques, objectives, key ideas, demonstrations, guided/independent practice, mistakes, annotations and mastery. Accept equivalent correct moves where objective permits; preserve tablebase/engine correctness.
- Progress: distinguish viewed, practiced, remembered, mastered and due; preserve stable IDs, FSRS and progress. Do not equate completion with mastery.
- Content: preserve Hugging Face on-demand catalog, integrity checks, offline cache, downloads/cancellation/recovery and user data. Do not redownload existing catalog or introduce unauthorized content redistribution. No paid dependencies unless explicitly approved.

## 9. Execution loop and evidence
Place `HANBIT_DESIGN_MASTER.md`, `hanbit_ui_audit_v3.py` and screenshot in project root. Inspect script CLI. Initialize `python hanbit_ui_audit_v3.py init --inventory screen_inventory.json`; existing V1/V2 queue: `python hanbit_ui_audit_v3.py upgrade` (backs up legacy queue and requeues insufficient evidence). `next` prints task. For each task:
1. Understand source, purpose, tasks, dependencies and states.
2. Render and observe baseline; capture evidence.
3. Diagnose concrete issues and user impact; severity critical/high/medium/low.
4. Retrieve relevant evidence and patterns, reuse research register. Consider alternatives for consequential changes; choose based on evidence, cost, regression risk.
5. Implement smallest coherent improvements; reuse shared components and tokens. Preserve features and data.
6. Render after and masked views; test behavior, responsive states, accessibility and relevant performance; execute real tests, capture logs.
7. Write report to `.hanbit-audit/report.json` (or controller-specified path). Obtain exact schema with `python hanbit_ui_audit_v3.py schema --id SCREEN_ID`. Replace every example value. Findings include severity/problem/resolution/evidence; changes and limitations explicit. Research records URL/finding/application/limitations. Criteria result/reason. Tests name/command/result/evidence. Visual records category/task/cues/evidence/result. Evidence list project-relative files with kinds before/after/masked/test-log. Keep unique per-task artifact paths; do not overwrite earlier evidence. Record actual test output, not invented success. For unchanged screens capture evidence and justify no change. For retired routes document removal and replacement; if no render possible report blocked and seek explicit resolution, not fake evidence.
8. Run `python hanbit_ui_audit_v3.py complete` and immediately follow next prompt. If blocked, save report and stop honestly; resolve blocker before resuming. Do not edit queue directly. Use `status`, `reopen --id ID` and `sync --inventory screen_inventory.json` as needed. Sync before final review if inventory changes; account for retired candidates. Reopen affected completed screens after shared changes.

## 10. Automation and interruption
Use deterministic scripts for repetitive inventory, testing and data operations; do not waste model context. Manual session follows next/complete until done. If a real agent CLI accepts prompt on stdin, run `python hanbit_ui_audit_v3.py run --agent 'ACTUAL_AGENT_COMMAND'` (optional `--max-tasks N`). In CLI mode agent writes report and returns; controller advances, never recursively invoke run. No assumed Iceman CLI. Single writer only; avoid concurrent controllers. Persist queue, research, artifacts, changes and blockers. Resume after usage limits without bypassing restrictions. No unapproved destructive operations, credentials exposure, wholesale rewrites, unnecessary dependencies, disabled tests, fake data or invented evidence.

## 11. Final application-wide review
Reconcile inventory with actual routes and states. Audit complete journeys: start course, board-search variation, download course, complete lesson, opening puzzle, failed puzzle review, endgame demonstration/practice, due review, analysis, storage management, offline/network recovery, resume unfinished learning. Test continuity, context, terminology, visual cues, back navigation, redundant steps, downloads and persistence. Repeat masked navigation across journeys. Recheck shared components, responsive layouts, accessibility, performance, offline and content integrity. Run full available build/lint/typecheck/test suite; distinguish baseline failures, resolve regressions. Report journeys with task/result/evidence and inventory_reconciled=true only when verified. Reopen invalidated tasks and rerun final review. Do not declare completion with unresolved critical/high findings or unavailable required verification.

## 12. Deliverables and definition of done
Deliver implemented app, research/rulebook, complete inventory, persistent queue, evidence, updated design system, tests and final report. Report total discovered/audited/improved/unchanged/blocked/unverified, severity counts, accessibility and visual navigation results, measurements, actual build/test outcomes, remaining debt and human verification needs. The controller checks report structure, required categories and artifact existence, not truth, screenshot content, research validity or independent test execution. Human testing remains necessary to establish real comprehension. Completion means coherent, usable learning journeys, not maximum changes. Begin reconnaissance, establish rulebook, inventory and baseline, initialize/upgrade and execute without unnecessary pauses.
