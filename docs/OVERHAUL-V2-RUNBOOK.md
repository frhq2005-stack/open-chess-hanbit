# Hanbit Chess — V2 Rescue & Overhaul Runbook (For Iceman)
This unified specification (docs/OVERHAUL-V2-RUNBOOK.md) replaces partial checklists with a single, spoon-fed execution plan for frhq2005-stack/open-chess-hanbit (branch web/best), built directly against docs/APP-REPORT.md and docs/FULL-BRIEF.md. Execute **one sprint at a time** and do not advance until every pass/fail gate is green.
*(Transparency note: docs/FULL-BRIEF.md and docs/APP-REPORT.md were extracted in full, including the exact Dexie schema, ts-fsrs integration, Polyglot book path, 34 SVG wireframe names, and known vitest failures. The docs/brief/pages GitHub directory page itself could not be accessed directly, so SVG references below use the exact filenames recorded in docs/FULL-BRIEF.md.)*
## 0. Current Baseline & Non-Negotiable Agent Rules
### Codebase Baseline (docs/FULL-BRIEF.md + docs/APP-REPORT.md)
| Layer | Current Implementation | Known Status / Gap |
|---|---|---|
| **Frontend & Routing** | React 19, TypeScript, Vite 8, React Router 7 (src/ui/routes.ts), Tailwind CSS 4 (src/styles.css), Phosphor icons | Active; mobile hubs need tighter reachability and unified polish |
| **Board & Rules** | @lichess-org/chessground (src/board/Board.tsx) + chess.js | Supports premoves, promotions, eval bar, draw brush, knight arrows, spotlight dimming |
| **Engines** | Local Stockfish WASM/JS worker (src/engine/engine.ts, src/engine/useAnalysis.ts) + Fairy-Stockfish (public/engine/fairy-stockfish*) | UI evaluations throttled to 250 ms (src/engine/throttle.test.ts) |
| **Local Database** | Dexie / IndexedDB (src/db/db.ts, DB name open-chess) with tables: games, puzzleAttempts, repertoire, lessonProgress, kv, clones, openingPacks, srs | ts-fsrs scheduler already lives in src/srs/scheduler.ts |
| **Static Assets** | public/data/opening-catalog.json, public/opening-packs/*.json, public/data/traps.json (333 traps in FULL-BRIEF.md; 332 in APP-REPORT.md), public/data/endgames.json (26 endgames), public/data/books/hanbit.bin | Several opening packs remain shallow and lack opening-themed middlegame/endgame puzzles |
| **Build & Mobile** | PWA (vite-plugin-pwa) + Capacitor 9 Android (android/, capacitor.config.ts, scripts/make-apk.sh), i18next (en.json, es.json) | vitest is not fully green: timezone-sensitive goals tests and i18n content-translation tests fail |
| **Workspace Caveat** | Untracked native/ folder may exist | Not part of the active product—do not edit or depend on it |
### Anti-Give-Up Protocol (Iceman Must Follow)
 1. **One sprint per turn.** Do NOT move to Sprint N+1 until every verification command for Sprint N passes and you paste the actual terminal output.
 2. **Zero stubs or shortcuts.** No TODO placeholders, no .skip() on failing tests, no generic filler prose, and no truncated lessons.
 3. **Always verify narrow mobile viewports.** Every UI change must be tested at 320x640 and 360x640 with bottom safe-area inset simulation.
 4. **Never break content validation.** Every data, lesson, trap, or opening edit must end with node scripts/content-report.mjs returning **0 errors**.
 5. **Preserve existing invariants.** Keep the 250 ms Stockfish UI throttle, deterministic pretty-printed JSON diffs, and no proprietary scraping.
## 1. Sprint 1 — Fix Broken Tests, Cut-Off Bottom UI & Zero-Scroll Board Cockpit
### Goals
 1. Make npm test 100% green by fixing the real root causes behind the timezone-sensitive daily/weekly goals tests and i18n content-translation tests.
 2. Eliminate cut-off bottom buttons on mobile/Android WebView.
 3. Refactor **every board-reliant screen** into a locked **Zero-Scroll Board Cockpit** (BoardShell) so users never have to scroll down to reach primary controls while looking at the board.
### A. Fixed 100dvh Board Cockpit CSS (src/ui/BoardShell.tsx + src/styles.css)
Apply this shared shell to all board-centric routes: /lessons/:id, /openings/lesson/:packId, /traps/:trapId, /endgames/:id, /play/bot/:botId, /play/local, /variants/:id/play, /analysis, /review/:id, /puzzles/*, and /middlegame/:puzzleId.
```css
.board-shell {
  height: 100vh;      /* fallback for older WebViews */
  height: 100dvh;     /* exact visible height with dynamic mobile bars */
  display: flex;
  flex-direction: column;
  overflow: hidden;   /* never scroll the whole page to reach buttons */
}

.board-shell__board {
  width: min(100vw - 0.5rem, calc(100dvh - 220px));
  aspect-ratio: 1 / 1;
  margin-inline: auto;
  flex: 0 0 auto;
}

.board-shell__scroll {
  flex: 1 1 auto;
  min-height: 0;      /* mandatory so flex children shrink and scroll */
  overflow-y: auto;
}

.board-shell__actions {
  flex: 0 0 auto;
  padding: 6px 8px max(10px, env(safe-area-inset-bottom));
}

.btn {
  white-space: normal;
  max-width: 100%;
  min-width: 0;
  overflow-wrap: anywhere;
}
```
Pairing 100dvh with env(safe-area-inset-bottom) ensures Android gesture and navigation bars never clip bottom buttons, and wrapping .btn prevents horizontal overflow on 320px–360px screens.
### B. Fixed 5-Zone Vertical Stack (Top to Bottom)
| Zone | Height Budget | Contents | Rule |
|---|---|---|---|
| **1. Slim Header** | 40px–44px | Back button, concise title/turn dot, and a single ⋮ menu icon | Move secondary settings, export/share, and info inside ⋮ |
| **2. Coach / Eval Strip** | 48px–56px | Reactive CoachAvatar + 1–2 line plain-English tip (or live player bar + clock/material diff in games) | Always adjacent to the board; tap to expand full note in a bottom sheet |
| **3. Board Canvas** | Remaining square space | Full-width Chessground board + thin side eval bar (Analysis/Review) | 100% visible simultaneously without scrolling |
| **4. One-Line Context Strip** | 34px–40px | Horizontally swipeable SAN move ticker (Games/Analysis/Review) or step progress dots (Lessons/Traps) | Horizontal swipe only—zero vertical expansion |
| **5. Pinned Action Dock** | 52px–56px + safe area | Max 4–5 thumb-friendly buttons (icon + 1-word label, min 44px height) | Primary CTA stays inside the thumb zone on every frame |
### C. Per-Mode Pinned Action Dock & Slide-Up Bottom Sheet
Stop stacking move trees, engine lines, opening theory notes, and chapter lists *underneath* the board. Move all secondary content into a draggable **slide-up bottom sheet** opened from the Action Dock so the board never leaves the viewport.
| Mode | Pinned Bottom Dock Buttons | Opened in Slide-Up Bottom Sheet |
|---|---|---|
| **Lessons / Openings / Traps / Endgames** | Prev · Hint · Next (or Check) · Notes | Full plan, chapter picker, Simple Words / Notation toggle |
| **Games / Bots / Local 2P** | Resign · Draw · Undo (vs Bot) · Hint · Moves | Full move list, captures, game info |
| **Analysis & Game Review** | Prev · Next · Auto · Brush · Lines | Engine evaluation lines, full variation tree, accuracy summary |
| **Puzzles** | Hint · Retry · Next · Explain | Theme tags, solution replay, related opening link |
### D. Test Stabilization
 * Fix timezone-sensitive daily/weekly goals tests by pinning the clock (vi.setSystemTime) or normalizing day-boundary math consistently.
 * Fix i18n content-translation tests so every referenced key exists in both src/i18n/en.json and src/i18n/es.json.
### Sprint 1 Pass/Fail Gate
 * npx tsc -b --noEmit → 0 errors.
 * npm test → 100% green (no .skip).
 * At 320x640 and 360x640 on every board-centric route: document.documentElement.scrollHeight <= window.innerHeight, full 8×8 board + coach/eval strip + 100% of primary buttons visible on initial load, zero clipped text, min 44px dock touch targets.
## 2. Sprint 2 — Audit & Repair Every Broken Lesson (Zero Hanging Queens, Full Checkmates)
### Problems to Fix
 * Beginner Level 1 includes a move that hangs the queen right next to the opponent's queen.
 * The Queen & King checkmate lesson ends prematurely once the queen reaches a knight's move away instead of completing the checkmate.
### A. Create scripts/audit-lessons.mjs
Write a Node script using chess.js that replays every lesson in src/features/lessons/lessonData.ts, every endgame in public/data/endgames.json, and every trap in public/data/traps.json. Fail with non-zero exit code if:
 1. Any lesson whose title or category contains checkmate or mate does **not** end with game.isCheckmate() === true.
 2. Any beginner lesson's "correct" move leaves the player's queen (or any undefended piece worth 3+ points) attacked by the opponent on the next turn without delivering checkmate, capturing equal/greater value, or carrying an explicit allowSacrifice: true flag with a clear explanation.
 3. Any lesson has fewer than 2 interactive steps or contains empty/placeholder coach copy.
### B. Rewrite Queen & King Checkmate (Full 4-Step Box Method to Checkmate)
| Step | Plain-English Idea Shown to User | Required Board Sequence |
|---|---|---|
| **1. Build the Box** | "Don't chase with random checks. Put your queen a knight's move away from the enemy king to trap it inside an invisible box." | Place the queen a knight's move from the enemy king without giving check |
| **2. Shrink the Box** | "Copy the enemy king's moves, keeping that same knight's distance, until it hits the edge of the board." | Mirror each king step at knight's distance until the king is trapped on the edge or corner |
| **3. Freeze the Queen (Stalemate Warning)** | "STOP moving your queen right here! Moving closer traps their king with no legal moves—that ends in a draw, not a win." | Highlight forbidden stalemate squares (such as c7 or b6 against a king on a8) |
| **4. March Your King & Mate** | "The queen cannot checkmate alone. Walk your own king over to guard the escape squares, then finish the game." | Walk the attacking king forward step by step and finish with a supported checkmate ("Kiss of Death" or "Edge Fence"), ending strictly on isCheckmate() === true |
### C. Repair Level 1 & Early Lessons
Run scripts/audit-lessons.mjs, replace the Level 1 hanging-queen move (and any other flagged errors) with safe, principled beginner moves teaching piece protection, center control, and development.
### Sprint 2 Pass/Fail Gate
 * node scripts/audit-lessons.mjs → **0 errors, 0 unflagged hanging-queen moves, 100% of checkmate lessons reach isCheckmate() === true.**
## 3. Sprint 3 — Replace ECO Jargon, Merge Traps into Openings & Fix Trap Perspective
### A. Kill Cryptic ECO Codes as Primary Labels
Beginners should not have to decode E50, C50, or A80 just to pick an opening. Never display ECO codes as card titles, section headers, or primary badges.
Add beginner-friendly **Playstyle Spectrum & Risk Tags** to public/data/opening-catalog.json and public/data/traps.json:
 * style: 'solid' | 'balanced' | 'positional' | 'sharp' | 'aggressive' (grounded in standard beginner opening classifications)
 * riskScore: integer 1 (Safe & Solid) to 5 (Wild & Aggressive) displayed as a clean horizontal spectrum pill
 * beginnerFit: boolean (Great for Beginners badge)
 * side: 'white' | 'black'
| Risk Score | Label | Representative Openings |
|---|---|---|
| **1** | Safe & Solid | London System, Caro-Kann Defense, Queen's Gambit Declined, Slav Defense |
| **2** | Balanced / Classical | Italian Game, Ruy Lopez, Scotch Game |
| **3** | Positional | Queen's Gambit, French Defense |
| **4** | Sharp / Tactical | Sicilian Defense (Najdorf, Dragon) |
| **5** | Aggressive / Gambit | Evans Gambit, Danish Gambit, Smith-Morra Gambit, King's Gambit, Albin Counter-Gambit |
Keep eco strictly as a small, muted JetBrains Mono tooltip inside the opening detail drawer.
### B. Merge Traps Into the Openings IA
 * Integrate **Traps & Refutations** directly inside the **Openings Hub** (/openings) using top segmented pills: All | White | Black | Traps | My Repertoire.
 * Inside every Opening detail sheet/page, render a **Common Traps in This Opening** list linking all matching traps from public/data/traps.json.
 * Keep /traps and /traps/:trapId routes working as aliases pointing to the unified experience so no links break.
### C. Fix Trap Refutation Perspective (Defending Side by Default!)
When studying a trap refutation, the learner must play as the **defending side** stopping and punishing the trap—never the side springing it.
 * Add mode: 'refute' | 'learn_trap' (default: 'refute') to TrapLesson.
 * In 'refute' mode:
   1. Set userColor to the defending side (opposite the trap attacker).
   2. Auto-flip the Chessground board so the user's defending pieces sit at the bottom.
   3. Animate the opponent's trap attempt move with a clear warning coach strip ("Watch out! They're trying a trap here—find the safe reply.").
   4. Explain in plain English **why** the tempting bad move loses and **how** the refutation punishes it.
 * Add a Vitest assertion in src/features/traps/trapCourse.test.ts verifying every refutation enforces userColor === defendingSide and boardOrientation === userColor.
### Sprint 3 Pass/Fail Gate
 * Zero ECO codes used as headline labels on /openings.
 * Every opening card displays its Safe ↔ Aggressive spectrum pill, White/Black badge, and linked Traps count.
 * trapCourse.test.ts passes with 100% defender-side verification.
## 4. Sprint 4 — Deepen Openings Into Real Middlegames + Add Themed Puzzles
### Current Gap
Core opening packs end too early (some stubs contain only 2 nodes, others stop after 7–8 moves) and lack linked **middlegame and endgame puzzles themed after each opening**.
### Local Build Pipeline (scripts/build-deep-openings.mjs)
Extend the existing content scripts (scripts/enrich-from-eco-tsv.mjs, scripts/merge-chessreps.mjs, scripts/build-polyglot-book.mjs) to build deep, offline-ready packs from open datasets:
 1. **Extend lines into middlegame tabiyas:** Pull human frequency weights from the Lichess Elite Database (database.nikonoel.fr, 2500+ vs 2300+ from Dec 2021), Lichess Open Database PGNs, and TWIC, combined with the existing Polyglot book (public/data/books/hanbit.bin). Push core main lines to **20–32+ plies (10–16+ full moves)** so every course drops the player into a playable middlegame.
 2. **Add a middlegamePlan object** to every opening pack:
   * goal: 1 plain-English sentence explaining where your pieces belong.
   * watchFor: 1–2 common opponent threats.
   * pawnBreak: which pawn moves forward to challenge the center (described in plain words).
 3. **Link opening-themed middlegame & endgame puzzles:** Filter lichess_db_puzzle.csv.zst on its OpeningTags column (PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags,DailyDate) and match endgame themes from public/data/endgame-puzzles.json. Output 10–20 compact themed puzzles per core opening into public/data/opening-puzzles/<packId>.json.
 4. **Expose two launch pills inside every Opening detail page:** Middlegame Drills and Endgame Drills themed directly to that opening.
 5. **Reconcile catalog counts & JSON formatting:** Account for all 55 pack files in public/opening-packs/ against public/data/opening-catalog.json and emit deterministic pretty-printed JSON.
### Sprint 4 Pass/Fail Gate
 * Core openings (Italian, Ruy Lopez, London, Queen's Gambit, Sicilian, Caro-Kann, French, Scotch) all reach **10–16+ full moves (20–32+ plies)** with a middlegamePlan and linked themed puzzles.
 * node scripts/content-report.mjs → **0 errors**.
## 5. Sprint 5 — New Expressive Mascot & Plain-English Beginner-First Coach Voice
### A. Crisp Geometric Mascot (src/ui/CoachAvatar.tsx)
Replace the ugly, uncreative mascot with a clean, custom geometric **Knight-Bot / Friendly Coach** SVG styled directly in Hanbit's Workshop palette (#191C33 navy, #262A48 panel, #FFC93C sun gold, #3560DA cobalt, #FFFCF5 off-white, 2.5px crisp strokes).
Support 4 reactive mood states:
 * neutral — warm smile, calm posture
 * thinking — eyes glanced toward the board, tilted brow
 * celebrate — #FFC93C sparkle eyes on strong moves and checkmates
 * alert — surprised, encouraging expression on mistakes/traps (never angry or depressing)
### B. Unmissable Coach Bar
Render the CoachAvatar (44px–48px) directly inside Zone 2 of BoardShell (right next to the board) with a high-contrast background and max 2 crisp lines of Plus Jakarta Sans (14px / 20px), plus a quick Simple Words / Notation toggle pill.
### C. Plain-English Beginner Coach (src/chess/coachExplain.ts)
 1. **Hard-ban robotic filler lines:** Reject strings like "The opponent is playing a move...", "Good move", or "White to move" via a Vitest check.
 2. **Default mode = Simple Words (zero raw algebraic notation!):** Explain the **idea** using everyday chess concepts: **center, protect, attack, trap, king safety, escape square, fork, pin**.
   * **Bad:** "1. e4 e5 2. Nf3 attacks e5 while Nc6 defends it."
   * **Good:** "Jump your knight out toward the middle to attack their free pawn—and clear space to castle your king to safety."
   * **Bad:** "Qb6?? stalemate."
   * **Good:** "Careful! Moving your queen here takes away their king's last escape square without giving check—that ends in a draw!"
 3. **Optional Notation toggle:** Lets advancing players reveal algebraic notation (Nf3, Qb6) right beside the plain-English idea whenever they are ready.
### Sprint 5 Pass/Fail Gate
 * CoachAvatar.tsx displays all 4 mood states cleanly in Workshop colors.
 * Zero banned filler strings or untranslated coordinate-only prompts in Simple Words mode.
## 6. Sprint 6 — Whole-App Visual, Typography & Ecosystem Overhaul
Unify every single screen across the 34 SVG wireframes listed in docs/FULL-BRIEF.md (docs/brief/pages/*.svg) into one cohesive ecosystem:
### Design System, Typography & Motion
 * **Typography:** Locally bundled **Plus Jakarta Sans** (headings, UI labels, plain-English coach notes) paired with **JetBrains Mono** (font-variant-numeric: tabular-nums) for SAN move tickers, timers, engine evaluations, ratings, and W/D/L bars so digits never jitter horizontally.
 * **Tactile Workshop Hierarchy:** #191C33 canvas, #262A48 panels, 2.5px crisp borders, 4px hard bottom shadows, press-down button transforms, and **one primary #3560DA CTA per view**.
 * **Motion:** Animate transform and opacity only, tie motion to actions, respect prefers-reduced-motion, and maintain complete empty/loading/error states and aria-label attributes on icon-only buttons.
 * **Navigation:** Keep 5 primary thumb-zone tabs—**Today** (/), **Study** (/lessons), **Play** (/play), **Review** (/games), **Me** (/profile)—with pinned top segmented pills (src/ui/HubTabs.tsx) so every active route sits within 1–2 taps.
### Closed-Loop Ecosystem Connections
 * **Opening ↔ Traps ↔ Puzzles ↔ Play:** Every opening card links directly to its refutation traps, themed middlegame/endgame drills, and 1-tap bot sparring from that position.
 * **Review ↔ FSRS (src/srs/scheduler.ts):** Every reviewed blunder feeds the unified ts-fsrs queue (srs table in Dexie) and flags a leak badge on the matching opening card.
 * **Board Cockpit Everywhere:** Confirm every board-centric wireframe (lesson-player.svg, opening-lesson.svg, trap-lesson.svg, endgame-player.svg, middlegame.svg, play-bot.svg, play-local.svg, variant-play.svg, review.svg, analysis.svg, puzzle-rated.svg, puzzle-rush.svg, puzzle-mistakes.svg, puzzle-review.svg) uses BoardShell.
 * **Hub & Progress Wireframes:** Polish home.svg, goals.svg, training.svg, review-due.svg, profile.svg, settings.svg, lessons.svg, curriculum.svg, openings.svg, opening-trainer.svg, traps.svg, endgames.svg, play-hub.svg, league.svg, variants.svg, variant-setup.svg, clones.svg, puzzles-hub.svg, games.svg, import.svg with consistent tokens and spacing.
### Final Definition of Done
 1. npx tsc -b --noEmit → 0 errors.
 2. npm test → 100% green.
 3. node scripts/content-report.mjs → 0 errors.
 4. node scripts/audit-lessons.mjs → 0 errors.
 5. npm run build → clean production build.
 6. bash scripts/make-apk.sh → clean debug Android APK.
 7. Mobile check at 320x640 and 360x640 confirms zero outer page scroll on every board-centric screen and zero clipped bottom buttons.
## 7. Copy-Paste Kickoff Prompt for Iceman
> Read docs/FULL-BRIEF.md and docs/OVERHAUL-V2-RUNBOOK.md. Start **Sprint 1 ONLY**: fix the existing vitest failures (goals timezone + i18n content translations), build src/ui/BoardShell.tsx with the locked 100dvh 5-zone Zero-Scroll Board Cockpit layout + env(safe-area-inset-bottom) pinned Action Dock + slide-up bottom sheet + .btn wrapping, and apply it to Lessons, Games, and Analysis first. Do NOT start Sprint 2 yet. Do NOT skip any failing test. When finished, run npx tsc -b --noEmit, npm test, and npm run build, paste the outputs, and wait for my green light to begin Sprint 2.
