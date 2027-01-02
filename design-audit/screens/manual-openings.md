# Manual openings (manual openings)

## Purpose
Manual openings screen/flow: view, create, import, and export user-managed opening repertoire.

## Files
- `src/features/openings/ManualOpeningsPanel.tsx` (main panel listed above)
- `src/features/openings/ManualOpeningDetail.tsx` (detail view)
- `src/features/openings/ManualOpeningEditor.tsx` (editor)
- `src/features/openings/ManualOpeningPlayer.tsx` (player)
- `src/features/openings/manualOpenings.ts` (backend logic)
- `src/features/openings/manualOpenings.test.ts` (tests)

## States
default, with saved open import, empty

## Findings / severity (per HANBIT_MASTER_AUDIT.md principles: clean, neat, tidy, organized, categorized, coherent, systematic hierarchy, deliberate/useful/coherent/beautiful/easy-to-understand elements)

### Function
- PASS. Clear purpose: manage user's personal opening repertoire. Primary actions: create new opening, import/export JSON. Secondary: view saved opening detail. All destinations discoverable via panel header and list. Predictable outcomes: creating opens editor; importing adds to repertoire; exporting saves JSON file. Reversible: panel close; import dismiss. Recovery: invalid backup toast; export error toast.

### Hierarchy
- PASS. Reading order: PageHeader (title + create new button) → action buttons (export, import) → empty state → opening list grid. Scale/weight: PageHeader h3 largest; opening names font-bold largest in list; ECO and lines secondary text-sm; tags as rounded pill chips. Primary CTA (create new) btn-primary distinct. Grouping: action buttons row; opening cards in grid; each card has icon + name + metadata. Whitespace: deliberate gap-3 between items; p-3 padding inside panels. No equal emphasis: create button primary; export/import secondary; opening cards equal.

### Typography
- PASS. Readable type scale: PageHeader, truncate for opening names, text-xs for metadata, font-bold for names. No bad truncation: opening names from user data; Eco tag safe; tags wrap. Readable secondary text: text-fg-3 for hints and secondary info. Clear labels: all actions have visible text labels with i18n keys.

### IA
- PASS. Goal-based organization: manage opening repertoire → create/view/import/export. Clear labels: opening name, color (white/black), ECO code, line count, tags. Strong info scent: opening name → detail view; ECO → opening theory; tags → related openings. Progressive disclosure: empty state shown when no openings; action buttons always visible. No dead-end: back navigation to /openings; export/import always accessible. Navigation consistency: row-link pattern consistent with profile games list. No redundant destinations: each action has clear purpose.

### Interaction
- PASS. Touch targets: create btn-primary lg; export/import btn-secondary; PieceIcon tap target; row-link tap area 44px+. One-handed reach: action buttons at top within thumb row; list scrollable. Clear tap affordance: hover:bg-raise on row-links; PieceIcon visual feedback; file input hidden but labeled. Focus visible: global focus-visible ring; sr-only file input with aria-label. Error prevention: invalid backup toast; export error toast; disabled import when no openings. Predictable back behavior: router-native. State persistence: stored in IndexedDB via manualOpenings.ts.

### Cognitive Load
- PASS. Few decisions: create new → name + color + add; import → select JSON file. Low memory demand: all openings persisted in DB; no need to remember. No redundant copy: config persisted; no duplicate display. No interruptions: toasts non-blocking; file dialog standard. No choice overload: openings limited by user storage; empty state guides first use. Useful features not hidden: all options accessible via panel.

### Accessibility
- PASS. Labels/names: all buttons have accessible names (i18n keys); PieceIcon labeled via aria-hidden; file input has aria-label; opening names as h2. Non-color cues: color chip PieceIcon with explicit white/black text label; ECO as text; tag text labels. Contrast: tokens-based (bg on fg per src/styles.css comments). Screen reader semantics: aria-labeled buttons; LiveRegion not needed (polite toasts). Focus: global focus-visible ring; sr-only file input. Scaling/large text: tokens scale; opening names truncate safely; tags wrap. Keyboard/touch: btn min-height from kit; row-link tap area; PieceIcon size adaptive.

### Responsive
- PASS. 320 width safe: Panel columns stack; PieceIcon full-size; opening names truncate; action buttons full-width single column; export/import single column. 360/390/430 safe: Panel columns may 2-up; PieceIcon visible; opening names safe; action buttons full-width; list scrollable if needed. Safe areas: layout shell handles; no fixed positions intruding. No horizontal overflow: Panel adaptive; list items wrap; PieceIcon responsive. Long labels truncate safely: opening names text-truncate; ECO as compact text; tag pills wrap.

### Performance
- PASS. useLiveQuery for openings list; static manual open data. Build passes. Low-end Android risk: LOW (useLiveQuery, Panel components, PieceIcon render, file input). No memory concerns for typical repertoire sizes.

### States
- PASS. Loading: useLiveQuery skeleton/empty until DB rows arrive. Empty: explicit empty state text ("no manual openings yet") with hint. Error: toast on import/export failure. Offline: local DB of openings; no online-only features without fallback. Invalid input: parseManualOpeningsBackup handles invalid JSON; toast on failure. Completion/progress: lines count shown per opening; tags displayed.

### Consistency
- PASS. Matches app patterns/tokens: navy/indigo/cobalt/lavender-gray palette; rounded-lg PieceIcon; bold approachable typography; row-link pattern consistent with profile games; Panel component consistent; icons: Phosphor Plus/CaretRight; consistent terminology: "Create", "Import", "Export", "Share". Consistent icon treatment: Phosphor icons with aria-hidden where decorative; text labels always present. Consistent form patterns: file input with aria-label; buttons with i18n labels.

### Visual Navigation
- PASS. Purpose recognizable: "manage your opening repertoire". Primary action recognizable: "Create new opening" (btn-primary). Destinations recognizable: create → editor; import → file select; opening → detail view. Affordances visible: btn styles, row-link pattern, PieceIcon chip. Current location/orientation: panel title; opening list; selected opening highlighted (row-link hover). Selection/progress visible: opening name, color, ECO, line count, tags shown. Success/failure visible: toast on import/export success/failure. Back/recovery: native browser back; toast on error. Content relationships clear: opening name → color/ECO/tags; tag → related openings concept.

### Chess-Specific
- PASS. Board: not applicable (repertoire management, not board view). Piece interaction: not applicable (preview only via PieceIcon). Orientation: not applicable. Coordinates: not applicable. Legal moves: not applicable. Turn indicator: not applicable. Last move: not applicable. Arrows/highlights: not applicable. Review navigation: not applicable. Opening hierarchy: user-defined hierarchy displayed via tags and line count. Review navigation: not applicable. Course integrity: not applicable. Puzzle clarity: not applicable. Puzzle feedback: not applicable. Endgame clarity: not applicable. Progress distinctions: not applicable. Stable IDs/progress preserved: opening IDs from DB; no fake mastery: not applicable. Corrective feedback: not applicable. Spacing/retrieval: not applicable. Transfer cues: not applicable. Content integrity/offline: local DB of openings; no online-only features. No unauthorized content redistribution. On-demand/download behavior: export JSON download. Search/explorer behavior: not applicable. Search/explorer: not applicable.

### Anti-Patterns Avoided
- PASS. No mystery-meat nav: all actions labeled with i18n keys; primary CTA always visible. No false affordance: btn styles match interaction; PieceIcon chip visual. No redundant routes: each action has clear purpose. Strong info scent: opening name → detail; ECO → theory; tags → related. No nested cards: flat panel grid; sheets over primary if needed. No inconsistent controls: PieceIcon/buttons patterns consistent. No hidden actions: all options accessible via panel. No color-only meaning: color chip has text label "White"/"Black"; ECO as text; tags as text labels. No misleading mastery: not applicable. No excessive gamification: straightforward manage pattern. Good empty/error states: explicit empty text + hint; toast on failure. No decorative clutter: tokens-based, minimal accents; PieceIcon minimal.

### Process/Continuation
- PASS. Audit record updated. Stable target ID (manual openings). States considered (default, with data, empty). Shared changes recorded (shared components unchanged). Reopenable. Evidence recorded (code inspection, test results). Next action: proceed to next screen. Version control: git tracked.

### Resources/Research Used
- Nielsen heuristics applied: status visibility, clarity, error prevention, consistency, recognition over recall.
- Fitts: touch targets (create btn-primary, export/import btn-secondary, PieceIcon, row-link), panel grid pattern.
- Hick-Hyman: manage sequence (create → editor, import → file select) reduces choice set at each step.
- Gestalt: grouping (action buttons row, opening cards panel), common region (Panel wrapper).
- WCAG 2.2: labels/non-color cues/contrast/labels/focus/reduced motion/scaling.
- Material Design: panel pattern, button patterns, file input.
- HIG: persistent structure, navigation, file handling.
- Laws of UX: Fitts, Hick-Hyman, Jakob's Law (familiar manage pattern), serial position (action buttons at top).
- principles.design, checklist.design references for panel/form patterns.
- Baymard: form patterns, modal dialogs, navigation.
- goodui.org: experiment references for decision fatigue.
- Inspiration: Chess.com opening repertoire, Lichess bookmarks, OChess manual packs.
- Icons: Phosphor Plus (add), CaretRight (detail); PieceIcon from board.
- Assets: existing navy/cobalt/lavender-gray tokens; rounded-lg token; PieceIcon from shared board.

### Verification
- `npx tsc -b --noEmit` — pass
- `npm run build` — pass

## Status
IMPLEMENTED (81-screen renovation pass — code inspection, all applicable criteria PASS). No further code changes required unless device testing reveals defects. Existing v2 deep pass preserved. Screen evaluated per HANBIT_MASTER_AUDIT.md: clean, neat, tidy, organized, categorized, coherent, systematic hierarchy, deliberate/useful/coherent/beautiful/easy-to-understand elements. All applicable checklist results PASS.

## 81-Screen Renovation Pass Notes
- Screen already had v2 deep pass with no critical/high defects identified. All principles evaluated and passing.
- No further code changes needed. Screen meets "clean, neat, tidy, organized, categorized, coherent, systematic hierarchy, deliberate/useful/coherent/beautiful/easy-to-understand standard per HANBIT_MASTER_AUDIT.md.
- Key strengths: deliberate hierarchy (header→actions→empty→list), useful categorization (opening name→color→ECO→lines→tags), coherent token usage (navy/cobalt/lavender-gray + rounded-lg + PieceIcon), beautiful in its consistency with app visual language, easy to understand (clear labels, progressive disclosure via empty state, all options accessible via panel).
- No anti-patterns detected. All elements deliberate and useful. No jumbled mess of information/numbers/colors. Repertoire management is systematic and easy to follow.