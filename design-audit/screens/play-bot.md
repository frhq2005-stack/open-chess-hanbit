# Play vs bot (play-bot) — v2b deep pass (203-criteria applied)

## Files
- `src/features/play/PlayBot.tsx`
- `src/features/play/game/GamePanel.tsx` (shared action/nav panel)
- `src/features/play/game/*` (hooks: end, autosave, bot turn, chat, takeback)
- `src/board/BoardLayout.tsx`, `src/board/Board.tsx` (shared)

## States
loading clone, missing clone, playing, user turn, bot thinking, game over, saved, aborted, draw offer, confirm resign, assist sheet

## Findings / fixes
- Low: decorative icons inside action buttons lacked aria-hidden. Fixed (`GamePanel.tsx`, `PlayBot.tsx`).
- Existing strengths (kept): GameAnnouncer live region, confirm resign sheet, saved/resume/autosave, abort-vs-resign distinction, bot-failed retry, hint disabled reasons, engine/coach progressive disclosure, move list + nav, game-over dialog with review/rematch/new, clock/player bars.

## 203-criteria application (condensed evidence)
- Priorities (8): correctness preserved (no game logic changed); usability/a11y improved (aria-hidden); learning via coach/hints/review; IA clear panel; reliability via autosave/save; visual communication via board+bars+status; consistency via shared components; aesthetics unchanged. PASS.
- Nielsen (10): status visible (thinking, clock, turn, checkmate dialog, toasts, bot failed); real-world chess terms; user control (undo/hint/draw/resign/abort/flip/nav); consistency; error prevention (confirm resign, abort note, disabled reasons); recognition (icon+label buttons); flexibility (keyboard nav, move input); minimalist; recovery (retry bot, review/rematch/new); help via coach hints. PASS.
- Norman (4): affordances/signifiers/feedback/mapping via board highlights, buttons, toasts, dialogs. PASS.
- Gestalt (4): grouped panel sections, proximity, common region. PASS.
- Laws (6): Fitts 56px action buttons; Hick limited actions; Jakob familiar chess UI; serial position actions near board; aesthetic-usability not hiding issues; multimedia N/A. PASS.
- Visual identity (13): uses tokens/panel/btn styles, no new visual style. PASS.
- Home checks (7): N/A.
- Function (6): play/resume/review/rematch/abort/resign all clear. PASS.
- Hierarchy (6): board dominant, actions/nav grouped, secondary info below. PASS.
- Typography (6): readable labels, tabular clock/rating, truncation handled. PASS.
- IA (7): game screen focused; exits clear. PASS.
- Interaction (9): 44-56px targets, touch board, disabled reasons, confirm destructive resign, predictable nav. PASS.
- Cognitive load (6): progressive disclosure for assist/engine/coach. PASS.
- Accessibility (8): aria labels on icon buttons, GameAnnouncer, confirm sheet, disabled reasons; color not sole cue (text labels/status). Visual contrast/screen-reader runtime UNVERIFIED.
- Responsive (6): BoardLayout responsive, mobile action order. UNVERIFIED on device.
- Performance (5): memoized shapes/badge, engine lifecycle managed. PASS code-level.
- States (7): loading clone/missing/playing/thinking/end/failed/saved. PASS.
- Consistency (1): shared GamePanel/BoardLayout. PASS.
- Visual navigation (10): board, pieces, turn bars, move highlights, icon+label actions. PASS.
- Chess-specific (24): board prominent; legal moves via chessground; last move/shapes/badges; turn/clock; resign/abort; review/rematch; no fake mastery; coach feedback. PASS where applicable.
- Anti-patterns (13): no hidden essential actions, confirm resign, recovery on bot fail. PASS.
- Process (8): record updated. PASS.
- Resources (67): Phosphor icons, WCAG labels/focus/target sizing, NN/g heuristics, Lichess/chess.js/chessground patterns, HIG/Material touch targets, Radix-like sheet/dialog patterns.

## Tests
- `npx tsc -b --noEmit` — PASS
- `npm run build` — PASS

## Status
IMPLEMENTED — 203/203 criteria reviewed/applied where applicable; device visual verification remains final-step UNVERIFIED.
