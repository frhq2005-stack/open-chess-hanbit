# Board cockpit and editor fixes

Date: 2026-12-29  
Branch: `web/best`

## What changed

- BoardShell now sizes its chessboard from the actual remaining cockpit space and reserves room for the board's drawing controls. The previous viewport-height cap made phone boards unnecessarily small; the toolbar could also extend into the next strip.
- BoardShell headers are more compact on phones, and move-tree/context buttons have enough height to avoid clipping.
- Trap lessons use a shorter, fixed-height status strip. Step progress and wrong-move/refutation feedback are combined with the coach message, so the board stays in the same position while the lesson advances.
- The manual opening editor uses the existing styled `.field` controls instead of the undefined `.input` class. Its opening-details and tree controls remain easy to reach while the primary move/branch/save actions use less vertical space.
- The legacy opening-lesson editor also uses `.field` controls, fixing its unstyled inputs and selectors.
- Drawing controls stay on one row on narrow boards and can be scrolled horizontally instead of wrapping over the board or the controls below it.

## Files changed

| Path | Change |
| --- | --- |
| `src/styles.css` | Fit the board to the free cockpit area; reserve 48 px for its toolbar; compact headers and strips; prevent context controls from clipping; keep the drawing toolbar in one scrollable row. |
| `src/board/Board.tsx` | Keep drawing toolbar buttons from shrinking or wrapping, allowing narrow screens to scroll the tools. |
| `src/features/traps/TrapLesson.tsx` | Compact the trap coach/status strip, show step progress there, and avoid duplicate warning text and a separate context row. |
| `src/features/openings/ManualOpeningEditor.tsx` | Use styled fields, expose details in the header and tree in the move strip, and reduce the action dock to a compact mainline/branch/save row. |
| `src/features/lessons/OpeningLessonEditor.tsx` | Replace undefined `.input` classes with the shared `.field` style. |
| `e2e/hubs.spec.ts` | Assert minimum phone board sizes, visible fields, drawing-toolbar clearance, trap dock clearance, and the existing visual opening flow. |
| `docs/agent/PROGRESS.md` | Record the task context and release result. |
| `docs/agent/BOARD-COCKPIT-CHANGES.md` | This implementation and verification handoff for future agents. |

No lesson/opening content, saved user data, dependencies, or database schemas were changed.

## Verification

- `npm run typecheck` passed.
- `npm test` passed: 757 tests.
- Changed-file `oxlint` passed. Repository-wide `npm run lint` still reports existing errors in untouched scripts and `src/chess/polyglot.ts`.
- Focused Playwright board/editor flows passed, including the trap-refutation move-alignment test and manual editor flow at 320x640 and 360x640.
- Browser screenshots were inspected at 320x640, 360x640, and 1280x860. No physical Android screenshot test was performed.
- Full Playwright suite: **72 passed, 14 failed** (86 tests, 12 minutes). Failures were: two-player saved-game toast, Home daily-puzzle Retry, legacy lesson-creation route (desktop and mobile), unknown-link return-to-home (desktop and mobile), a desktop navigation selector matching two Puzzles links, Home destination-link assumptions (desktop and mobile), Play setup button viewport (desktop and mobile), removed Repertoire tab, an old expectation that `/openings` mounts a board, and lesson-puzzle status feedback. These tests do not indicate failures in the changed board/editor flows; the changed trap-alignment and manual-opening responsive flows passed. The suite is not fully green.

## APK

APK build, signature, release URL, and SHA-256 will be recorded here after packaging.
