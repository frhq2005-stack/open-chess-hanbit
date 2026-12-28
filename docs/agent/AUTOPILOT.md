HANBIT AUTOPILOT
You are working on the owner's personal chess app (React, Vite, Capacitor). Do the tasks below in order, one at a time, without asking the owner anything. The big spec docs/agent/MASTER.md is reference only: open a section when a task names it.

FIRST
1. Save this file as docs/agent/AUTOPILOT.md and add to the top of AGENTS.md: "Read docs/agent/AUTOPILOT.md and docs/agent/PROGRESS.md, then continue the next task."
2. git status; commit all current work; git push. Never lose uncommitted work again: push after every task.
3. Run scripts/make-apk.sh once to prove the build works.

RULES FOR EVERY TASK
a. Read the code first: use grep, then open only the needed lines. Write 3 lines in PROGRESS.md: what happens now, what should happen, which files.
b. Unsure how a library works? Read its types and README in node_modules. If you have a web tool, read the official docs. Never guess an API.
c. Change as little as possible. Do not remove any feature, lesson, opening, trap, puzzle or user data.
d. Check: npx tsc -b --noEmit (or the repo's typecheck script), npx vitest run <tests you touched>, then scripts/make-apk.sh.
e. Commit, push, and log in PROGRESS.md: commit hash, APK path, what to try on the phone, what was NOT tested.
f. Never say "works" for something you did not run. Never weaken a test.
g. After 3 failed tries write BLOCKED with the exact error and go to the next task.
h. Do not stop between tasks. If the session ends, the next one reads PROGRESS.md and continues.

TASKS
1. SPEED. Measure app start, tap-to-piece response and lesson opening (use performance.now logs or Playwright; say which). Fix the slowest. Measure again. Likely causes: engine messages re-rendering the whole screen (limit updates to 4 per second), big data imported at start (use dynamic import()), heavy shadows or filters on the board.
2. LESSON SCREEN. Openings and traps at 360x640: header, board, comment, buttons all visible without page scroll. Use a flex column with height:100dvh; board width min(100vw, 100dvh - 260px); only the comment box scrolls (min-height:0; overflow:auto). Show the pack or trap's own comment for the current move.
3. ENDGAMES. Make /endgames/:id use the same Learn then Practice screen as task 2.
4. KNIGHT ARROWS. Every knight arrow is L-shaped: two-square leg first, then one. Find how arrows are drawn (grep for drawable, setShapes, autoShapes). Use a custom SVG shape or overlay.
   corner = Math.abs(to.row - from.row) === 2 ? {col: from.col, row: to.row} : {col: to.col, row: from.row}
   Path: from -> corner -> to, arrowhead along the last leg. Test all 8 moves, both board orientations.
5. DRAW TOOL. Check it on every board: drag draws, tap marks, same gesture erases, undo, clear, knights draw an L, board moves work again when draw mode is off.
6. SPOTLIGHT in lessons only: when explaining a move, dim all squares except the ones the comment is about. Never before the learner has guessed. Tap the board to turn it off.
7. LOOK (MASTER section 6). CSS variables: bg #FFFCF5, ink #23262F, sun #FFC93C, primary #3F6FF0, alert #FF5A36; dark bg #191C33, surface #262A48, ink #FFFCF5. Cards and main buttons: 2.5px solid border, hard shadow 4px 4px 0, press moves into the shadow. Do one screen per commit: Home, lesson, openings, puzzles, the rest.
8. NAVIGATION (MASTER section 7). Five tabs: Today, Learn, Play, Review, Me. No More page. List every old route and its new home first. Old links still work.
9. CORRECT LESSONS. Script that replays every lesson, pack, trap and endgame with chess.js and lists illegal positions or moves in docs/agent/CONTENT-REPORT.md. Fix clear errors; label the rest "needs review". Do not delete.
10. DEPTH. For every opening (not just Catalan/Caro-Kann/QGD): extend lines to the middlegame with a short reason per move and a plan card (MASTER section 11). Check every move with chess.js and the engine. Do not copy text from Ochess or books. Start with Catalan, Caro-Kann, Queen's Gambit Declined, then cover all remaining openings.

When all tasks are done or blocked, write a summary of 10 lines: what changed, the latest APK path, what the owner should try.
