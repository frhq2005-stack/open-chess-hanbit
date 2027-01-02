# HANBIT-MASTER

**Controlling specification for Hanbit Chess.** Revision 1.0, 28 December 2026. It replaces all earlier briefs, design files and agent task lists. Repository reality overrides any factual claim here; record the difference in `DECISIONS.md`.

Promise: **See the idea. Then make it yours.**

## Contents
0 How to use this file | 1 Status, facts, assumptions | 2 Audit and parity ledger | 3 Principles | 4 Domain model | 5 Creative direction | 6 Design system | 7 Information architecture | 8 Screens, states, accessibility | 9 Learning and memory | 10 Adaptation | 11 Openings and content | 12 Lesson runtime | 13 Move, Response, Reveal | 14 Idea Lens and coach | 15 Game pipeline | 16 Bots | 17 Position capture | 18 Quality of life | 19 Engineering | 20 Testing and release | 21 Research register | 22 Decision register | 23 Roadmap and tickets | 24 Agent instructions and templates | 25 Adversarial review | 26 SVG assets

To find a section: `grep -n '^## ' docs/agent/MASTER.md`, then read only that range. Skip section 26 until you need an asset.

## 0. How to use this file
- Store it as `docs/agent/MASTER.md`.
- Requirement IDs `R-*` are stable. Ticket IDs `T-*` are stable. Never renumber; add new ones.
- "Must" is required. "Should" needs a recorded reason to skip. "Hypothesis" must be measured before anyone claims it.

## 1. Status, facts, assumptions

| ID | Statement | Class |
|---|---|---|
| F-01 | The repository that has been inspected is `frhq2005-stack/open-chess-hanbit`. The request named `frhq2005-stack/open-chess`. Verify the remote before work. | Conflict to resolve |
| F-02 | Stack: React 19, Vite, Capacitor, Dexie, chessground, chess.js, Workers | Read from project documents and an older branch snapshot |
| F-03 | Web app at 0.16.0 had 34 routes, 18 variants, 8 languages, about 104,000 puzzles, 3,865 opening names, 52 courses, 332 traps | Document-reported; recount |
| F-04 | A later summary reports 0.16.1, branch `web/best`, a script `scripts/make-apk.sh`, and claims of finished tasks without measurements | Unverified |
| F-05 | Standard analysis in the APK was single-threaded lite Stockfish WASM; variants use Fairy-Stockfish | Document-reported; verify which engine serves each screen |
| F-06 | Test phones: Oppo F15 (ARMv8.0), Infinix Hot 12, Tecno Pova; exact variants unknown | Owner-stated names |
| A-01 | Minimum Android becomes API 29, as requested. This drops Android 8 and 9 installs, so ship it only after the owner confirms the F15 and others run Android 10 or newer | Decision with risk |
| A-02 | Owner wants a bright, friendly look with an edge, dark mode as an equal, and L-shaped knight arrows. Ornate and gloomy looks were rejected | Owner feedback |

Constraints: Android web UI in Capacitor; no native UI rewrite; iOS later from the same web code; offline and free; no account needed; no telemetry; keep app ID and signing.


## 2. Audit procedure and feature parity ledger
P0 produces `ROUTEMAP.md` and `FEATURE-LEDGER.md`. Method: list routes from the router file; grep for tables in the Dexie schema; list `src/data`, `public`, `src/assets`; count every content set from data files; open every route at 360x640 and capture it; record library versions from the lockfile.

Ledger columns: id, feature, current route, new home, data tables, content count, status (works, broken, unverified), test, screenshot. Rule R-PAR-1: no row may disappear. R-PAR-2: counts only rise, enforced by `content-inventory.test.ts`.

| ID | Feature (verify) | New home |
|---|---|---|
| FL-01 | Bot play, profiles, challenges, league, custom bot clones | Play |
| FL-02 | Two players, clocks, takeback, draw, resign, autosave | Play |
| FL-03 | 18 variants and custom setup | Play, Variants |
| FL-04 | Puzzles: rated, rush, streak, themes, daily | Learn, Tactics; Today shortcut |
| FL-05 | Opening names, explorer, packs, repertoire, spaced review | Learn, Openings |
| FL-06 | Traps | Inside their opening; also a filter |
| FL-07 | Courses, lessons, curriculum, endgames | Learn, Path and categories |
| FL-08 | Analysis, editor, tablebase, PGN and FEN | Review |
| FL-09 | Game review, grades, retry, video export | Review |
| FL-10 | Imports from paste, file, share, chess sites | Review, Import |
| FL-11 | Stats, goals, streaks, badges, weaknesses | Me |
| FL-12 | Coach providers, speech | Inside board screens; settings in Me |
| FL-13 | Backup, optional sync, settings, themes, pieces, sounds, languages | Me |
| FL-14 | Draw brush | Board toolbar everywhere |

Content rights: earlier research reported that some courses, traps, piece sets and sounds may lack redistribution rights. Keep them in place as the owner asked, record each in the ledger with `rights: unresolved`, add nothing further from those sources, and tell the owner before any public release. This is not legal advice.

## 3. Product principles
- R-P-1 Every taught move is tied to an idea the learner can act on.
- R-P-2 Learners act before they are told, except in clearly labelled demonstrations.
- R-P-3 A complete session fits in 10 minutes; a 3-minute option always exists.
- R-P-4 Each screen has one job and one primary action.
- R-P-5 Uncertainty is shown. No fake praise, inflated progress, false urgency or punishment.
- R-P-6 Correct chess and intact data outrank appearance and features.

## 4. Domain model
One set of types shared by all features. Store references, not copies.

```ts
type PositionKey = string;            // pieces + side + castling + legal en passant
type Position = { key: PositionKey; fen: string; variant: string };
type MoveRef = { from: string; to: string; promotion?: string; san: string; uci: string };
type Variation = { startKey: PositionKey; moves: MoveRef[] };
type OpeningNode = { key: PositionKey; eco?: string; names: string[]; edges: Edge[]; plan?: PlanCard };
type Edge = { move: MoveRef; role: 'main'|'alternative'|'mistake'|'trap'|'gambit'; why: Text; to: PositionKey; punish?: MoveRef[] };
type RepertoireEntry = { side: 'w'|'b'; key: PositionKey; uci: string };
type PawnStructure = { id: string; name: Text; plansWhite: Text[]; plansBlack: Text[] };
type Concept = { id: string; kind: 'tactic'|'strategy'|'endgame'|'opening'|'habit'; name: Text; prerequisites: string[] };
type Skill = { id: string; conceptIds: string[] };
type Annotation = { kind: 'attack'|'defend'|'pin'|'fork'|'discovered'|'weak'|'openFile'|'candidate'|'loose';
                    squares: string[]; from?: string; to?: string; label: Text; evidence: 'rules'|'engine'|'curated' };
type Item = { id: string; key: PositionKey; objective: Objective; accept: string[]; conceptIds: string[];
              source: Source; status: 'draft'|'checked'|'reviewed'|'flagged' };
type Card = { itemId: string; fsrs: FsrsCard };           // recall only
type Evidence = { id: string; at: number; conceptId: string; competency: Competency;
                  source: 'lesson'|'card'|'puzzle'|'game'|'bot'; gameId?: string; itemId?: string;
                  outcome: 'success'|'fail'; hintLevel: 0|1|2|3|4; assisted: boolean };
type Competency = 'recognise'|'recall'|'explain'|'retain'|'transfer'|'execute';
```
`Lesson`, `Exercise`, `Puzzle` and `PracticeItem` are views over `Item` plus ordering. Dataflow: a game mistake creates a Position, Evidence, optionally an Item and a Card; lessons, puzzles, bots and Today all read those same records. Evidence is append-only; removing it for a reclassified game is a rebuild from source, logged.


## 5. Creative direction

| Criterion (1 to 5, judgement) | Chess Atlas (paper, hand-drawn) | Chess Workshop (bright, framed, mascot) | Tactical Laboratory (dark, neon, 3D) |
|---|---:|---:|---|
| Distinctive | 4 | 3 | 4 |
| Approachable | 3 | 5 | 2 |
| Teaching clarity | 3 | 5 | 4 |
| Board readability | 3 | 5 | 3 |
| Accessibility | 3 | 4 | 3 |
| Light and dark harmony | 2 | 4 | 2 |
| Longevity | 4 | 4 | 2 |

**Selected: Workshop, sharpened ("Spotlight").** The owner rejected a corporate look, then a dark ornate lacquer look as ugly and depressing, and chose the bright direction with more edge. Workshop takes the Laboratory's one good idea, light on the squares that matter, and leaves neon and 3D behind.

Signature: **Spotlight**, the visual form of the Idea Lens. The board dims and only the squares behind the current idea stay lit. Support: ink outlines with hard shadows, a knight with a raised brow, short dry copy.

## 6. Design system
### 6.1 Color tokens
| Token | Light | Dark | Use |
|---|---|---|---|
| bg | #FFFCF5 | #191C33 | screen |
| surface | #FFFFFF | #262A48 | cards, sheets |
| ink | #23262F | #FFFCF5 | text |
| soft | #5F6370 | #B7BCDA | secondary text |
| edge | #23262F | #05060F | outlines, hard shadows |
| line | #EDE9DF | #2E3252 | dividers |
| sun | #FFC93C | #FFC93C | brand, progress, lit squares |
| primary | #3F6FF0 | #3F6FF0 | move and main button |
| alert | #FF5A36 | #FF5A36 | target, threat, errors (with icon) |
| success | #BFF0CF | #BFF0CF | success tiles |
| retry | #FFC4B8 | #FFC4B8 | retry tiles |

Text on sun, success and retry is always #23262F. Board light #F1F6FF, dark #9DBBEA, lit #FFE38A and #FFC93C, dimmed #8A90A6 and #5F6885 (light theme) or #555C7A and #3A405C (dark). R-DS-1: an automated test checks every text pair at 4.5:1 (3:1 for large text and controls). White on #3F6FF0 is close to the limit: use 16 px 600 or darken to #3560DA if the test fails. Square colors are distinguished by lightness, and lit squares also carry an inner 2 px ring for low vision.

### 6.2 Type
Poppins 600 (titles, buttons), DM Sans 400, 500, 700 (text). Both are under the SIL Open Font License; verify the files and ship the licence. Bundle subsets; system fallback for Japanese and Chinese; test Polish and Turkish glyphs.

| Style | Size/line | Weight |
|---|---|---|
| h1 | 30/36 | 600 |
| h2 | 22/28 | 600 |
| h3 | 17/24 | 600 |
| h4 | 15/22 | 600 |
| body | 15/22 | 400 |
| small | 13/18 | 400 |
| caption | 11/14 | 700 |

Use rem so system text size applies. Notation, clocks and evaluations use `font-variant-numeric: tabular-nums` (verify the chosen font has it; else a system monospace).

### 6.3 Space, shape, elevation
Base 8 with 4 for tight pairs: 4, 8, 16, 24, 32. Screen margin 16. Radius: board 14, button 16, card 22, hero 28. Touch target 48x48 minimum. Elevation is meaningful only: primary actions and hero cards get a 2.5 px edge and hard offset shadow (4 or 6); lists are flat. No blur, glass or gradients.

### 6.4 Icons
24 px grid, 2 px rounded stroke, filled state for the active tab: today (sun), learn (open book with a square), play (pawn), review (magnifier over board), me (knight head). Draw as inline SVG; no icon font.

### 6.5 Components and states
| Component | States |
|---|---|
| Button primary, secondary, quiet | default, pressed (moves into shadow in 80 ms), focus ring, disabled (no shadow), loading |
| HeroCard, TileCard, ListRow | default, pressed, focus |
| Tabs, SegmentedControl, Chip | selected, unselected, focus |
| Switch | on, off, disabled, with text label |
| BottomSheet | peek, half, full; focus trapped; back closes |
| ProgressBar, PathNode | locked, open, current, done, needs review |
| KnightSays | info, success, error, thinking |
| BoardFrame | play, question, reveal, spotlight, edit |
| Toast, Empty, Error, Skeleton, Offline | each with one plain sentence and at most one action |

### 6.6 Motion, sound, haptics
Piece 160 ms ease-out; sheet 220 ms; spotlight fade 180 ms; route change 150 ms fade; one reward bounce under 500 ms. Animate transform and opacity only. A knight arrow draws along its two legs (stroke-dashoffset) so the L is seen forming. Input is never blocked by animation. `prefers-reduced-motion`: fades only, arrows appear complete. Sounds: move, capture, check, success, retry, each optional; light haptic on move and success.

### 6.7 Board and arrows
Default pieces: the repository's cburnett set (verify its licence file). Coordinates toggle. Marks: selected, legal targets, last move, check.
- R-AR-1 A knight arrow is always L-shaped: start at the origin centre, travel the two-square leg first, one rounded right angle, then one square, arrowhead on the last leg. Detect `{|dx|,|dy|} == {1,2}`. Applies to lessons, engine, review and user drawings.
- R-AR-2 Unit tests cover all 8 knight moves in both orientations (16 cases).
- R-AR-3 Meanings: alert solid = threat or target; primary solid = the move; sun dashed = candidate. A text legend or label accompanies color.

### 6.8 Voice
The knight speaks at most two short sentences. Dry, warm, concrete. "f7 has one bodyguard." "Not yet. Your knight would be loose." Never mocks. Translate meaning.

### 6.9 Brand
Knight emblem with raised brow, standing against one lit square on a sun tile (A01). Monochrome (A02) for small or single-color contexts. Wordmark "hanbit" with an alert-coloured full stop (A03). Android adaptive icon: emblem inside the central 66% safe zone on a sun background; check circle and squircle masks. Convert wordmark text to paths before release.


## 7. Information architecture
Tabs: **Today, Learn, Play, Review, Me.** No "More".
- Today: continue, session, due reviews, one game finding, puzzle.
- Learn: Path | Library. Library: Openings (My repertoire, As White, vs 1.e4, vs 1.d4, other; traps and gambits inside), Tactics (loose pieces, forks, pins and skewers, discovered attacks, mating patterns, defence), Strategy (centre and development, king safety, pawn structures, pieces, files, planning), Calculation, Endgames (mates, pawn, rook, minor, queen), Model games, Courses.
- Play: quick game, bots, training bots, challenges, league, variants (small boards, new pieces, new armies, new rules), two players.
- Review: games (Mine, Study, Other, Unsorted), mistakes, analysis board, import, capture, editor.
- Me: progress, goals, achievements, customize, accounts and sync, backup, settings, help, about and licences.

Rules: R-IA-1 every old route maps to one home and old links redirect. R-IA-2 any lesson within 3 taps, continue within 1. R-IA-3 Android back closes sheet, then goes up one level, then exits from a tab root; answering a puzzle never leaves the module. R-IA-4 scroll and filter state survive navigation. R-IA-5 app reopens where the user left, after process death too. R-IA-6 search covers openings, lessons, concepts, games, courses and FEN. R-IA-7 header always names the section and context.

## 8. Screens, states, accessibility
Board template: header 48, board full width, one message card, action bar with at most four actions and one primary. At 360x640 the board, message and primary action are visible without page scroll; longer text scrolls inside the sheet. Landscape and tablet: board left, panel right. At 200% text the board shrinks to a minimum of 280 and the page may scroll; nothing overlaps.

| Screen | Asset | Notes |
|---|---|---|
| Today | S01, S02 | hero, two tiles, reviews row; 3-minute option |
| Lesson | S03 | spotlight gives context, never the answer |
| Opening page | S04 | idea line, lit key squares, five entry rows |
| Move Explainer | S05, S06, S07 | no leak before; consequence then reason |
| Review list | S08 | ownership badge on every row |
| Play | S09 | silent during independent play |
| Progress | S10 | separate competencies |
| Capture correction | S11 | confirm turn and castling |
| Empty, error, offline, loading | S12 | required on every route |

Accessibility (R-A11Y): TalkBack can read each square ("white knight, f3") and make every move by two activations; moves and results are announced through a polite live region in this order: your move, opponent reply, verdict, reason. No drag-only actions. Focus order follows reading order and returns after sheets. Safe-area insets. Color is never the only signal. 48 px targets. All 8 languages with English fallback labelled.

## 9. Learning and memory
### 9.1 Competencies, kept separate
Recognise, recall, explain, retain, transfer, execute. No single mastery percentage and no invented rating. A correct move is evidence of that move in that position, not of understanding.

### 9.2 Sequence
Orientation, demonstration, guided discovery, worked example, unaided retrieval, specific feedback, contrasting case, faded help, delayed recall, transfer. Skip demonstration and guidance when a diagnostic item is solved unaided.

### 9.3 Making it harder to forget
| Mechanism | How it is built | Evidence status |
|---|---|---|
| Retrieval and spacing | cards and fresh items on later days | strong general evidence [1][3] |
| Successive relearning | unaided success in distinct sessions; three is a starting rule, not proof | general evidence [2] |
| Interleaving | mix themes only after first understanding | average benefit, large variation [3] |
| Worked examples then fading | hint levels removed over items | general evidence; chess effect is a hypothesis |
| Meaningful encoding | each move linked to threat, structure, role, plan | hypothesis for chess |
| Prediction before reveal | section 13 | hypothesis for chess |
| Contrasting cases | near-miss position where the idea fails | hypothesis for chess |
| Error correction | show the exploit, retry, later new position | hypothesis for chess |
| Practical integration | bots and own games | supported by practice research [4][5], mechanism untested |

### 9.4 Encoding checklist (every lesson must pass; validator fields)
One idea; a named concept; a board action before the reason; a reason tied to squares; the opponent's best reply; one contrasting case; one unaided item; a later recall item; a transfer item with different squares or color; no answer leak.

### 9.5 FSRS contract
Use `ts-fsrs` (MIT) after verifying version and licence in the lockfile. FSRS schedules recall cards only. Desired retention default 0.90, user range 0.80 to 0.95. Ratings: wrong or solution revealed = Again; correct with hint = Hard; correct unaided = Good; Easy only if the user presses it. Never edit stability or difficulty by hand, never invent ratings, store every review log. Migrate existing SM-2 data additively: keep old fields, create the FSRS card from review history if available, otherwise set due date from the old due date. The project reports 20 to 30 percent fewer reviews than Anki's older algorithm [7]; that is from flashcard data, not chess, so do not advertise it.

### 9.6 Measuring (local only)
| Metric | Numerator / denominator |
|---|---|
| Delayed recall | unaided correct at 7 days (±2) / attempts in that window |
| Review burden | review seconds per week at the same desired retention |
| Hint dependence | attempts using any hint / attempts |
| Transfer | unaided correct on unseen items of a concept / such attempts |
| Mistake recurrence | own games with the same cause after training / own games with a chance for it |
| Execution | taken in game / chances detected |

Show counts beside percentages; hide percentages under 5 attempts. These describe one user and cannot prove the app caused a change. Do not lengthen sessions unless delayed recall or transfer improves.


## 10. Adaptation
For each concept and competency keep successes s and failures f from evidence in the last 90 days, assisted attempts excluded. Estimate `p = (s+1)/(s+f+2)` and `n = s+f`. States: New (n=0), Learning, Practised (p>=0.7, n>=5), Kept (also 3 unaided successes on 3 different days including one after 7 days), Slipping (recent failure after Kept).

Planner, pure and deterministic given (evidence, cards, content, date, minutes, seed):
```text
need  = min(1, sum(0.9^gamesAgo over own-game failures, last 20 games) / 3)
gap   = 1 - p           (0.5 when n = 0)
due   = min(1, dueCards / 6)
goal  = 1 if concept is in a chosen goal else 0
score = 0.45*need + 0.25*gap + 0.20*due + 0.10*goal   (only if prerequisites are Practised or passed by diagnostic)
```
Weights are a starting proposal. Session of 10 minutes: up to 2 easy warm-ups, due cards (at most 4 minutes), one focus concept, one application (bot or plan position), recap. 3 minutes: due cards, else one puzzle. Never more than one new idea. Difficulty: aim for roughly 4 successes in 5; after 2 misses step down and add a worked example; after 4 quick successes step up. The often-quoted 85% figure comes from simple classification learning [6]; treat it as a heuristic. Every recommendation states its reason: "You missed this fork in your game on move 17." The learner may always choose something else.

## 11. Openings and content
### 11.1 Graph
Nodes keyed by PositionKey so transpositions merge. Keep move history separately for repetition rules. Repertoire entries point to nodes.

### 11.2 Depth by purpose
A line ends at a stable middlegame position with a PlanCard: pawn structure; piece homes for both sides; breaks; one White and one Black plan; tactical motifs; pitfalls; likely endgames; a model game.

### 11.3 Plan Lab
From the PlanCard position the learner picks a plan and plays its first move, the opponent answers (section 13), then plays on against a bot limited to that structure's sensible moves. Success is the stated goal (for example "complete the break"), not winning.

### 11.4 Traps and gambits
Trap: position before; the inviting mistake; the punishment; what happens against the right defence; how to avoid it from the other side; one practice item. State plainly what the trapper loses if the opponent defends. Gambit: material count against compensation; accepted critical line; declined lines; what compensation must be used; one practice game.

### 11.5 First vertical slices (seed lines, legality checked; ideas need expert review)
| Opening | Seed | Core idea | Plans to teach |
|---|---|---|---|
| Catalan | 1.d4 Nf6 2.c4 e6 3.g3 d5 4.Bg2 | fianchettoed bishop presses the long diagonal | White: regain c4, pressure b7, prepare e4. Black: hold or return c4, break with ...c5 |
| Caro-Kann, Advance | 1.e4 c6 2.d4 d5 3.e5 Bf5 | develop the light bishop before ...e6 | White: space, kingside. Black: ...e6, ...c5 against d4 |
| Queen's Gambit Declined | 1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Bg5 Be7 | solid centre, unpin, free the c8 bishop later | White: minority attack or centre. Black: ...c5 or exchanges then ...c5 |

Then cover every existing opening and keep every existing pack; release requires all of them listed with status.

### 11.6 Pipeline
Source (own writing, public-domain game scores, or openly licensed data with licence recorded; database names as CC0, verify) then metadata (ECO, names, level, prerequisites) then legality check then engine check then concept tagging then lesson authoring then owner review then versioned pack. Engine refutation later flags the item and bumps its version. Do not copy annotations or diagrams from books or sites without permission. A language model may draft wording only from verified facts and its output stays `draft` until reviewed.

Validator (CI): legal FEN and moves, answers legal, result matches text, every trap and line replayed, unique ids, source and licence present, strings or labelled fallback, encoding checklist. Invalid items are `flagged`: still listed, labelled "needs review", never deleted.

## 12. Lesson runtime
Modes: demonstration (Next and Back), guided, independent, exploration (free board), assessment (fresh items).
```ts
type Lesson = { id: string; version: number; title: Text; conceptIds: string[]; level: 1|2|3; minutes: number;
  sources: Source[]; status: Item['status']; steps: Step[] };
type Step =
 | { t:'demo'; fen:string; moves:string[]; notes:Text[] }
 | { t:'predictMove'|'errorCorrect'; item:Item }
 | { t:'tapPiece'|'tapSquare'|'defend'; fen:string; question:Text; accept:string[]; wrong:Record<string,Text> }
 | { t:'planChoice'; fen:string; options:{ label:Text; uci:string; why:Text; sound:boolean }[] }
 | { t:'compare'; fen:string; a:string; b:string; better:'a'|'b'|'equal'; why:Text }
 | { t:'flashcard'; front:Text; back:Text }
 | { t:'playOut'; fen:string; goal:Goal; bot:BotId }
 | { t:'assess'; items:Item[] };
```
Hints, in order: 1 light the region; 2 show one relation; 3 name the piece or break; 4 reveal with reason. Each is recorded; level 4 counts as a failure for recall.

Feedback names squares and consequences: "Your knight on d4 is now loose; the queen on d8 sees it." Never only "Try again". Several valid moves are all accepted; puzzles claiming one solution are verified for uniqueness.

Templates (all positions checked):
- Beginner, mate in one: `r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4`, accept h5f7. Wrong c4f7: "The bishop capture is check, not mate. Look for mate first."
- Intermediate, opening idea: after 1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6, "Attack f7 a second time", objective accepts f3g5, reply d7d5. Distractor d2d3 is sound but does not meet the objective; say so.


## 13. Move, Response, Reveal
No required typed answer or word count. Optional note only.
```text
position -> awaitingMove -> evaluating -> opponentResponse -> reveal -> (comparison) -> completion
                ^                |                               |
                +----- retry ----+-------------------------------+
any state -> suspended (resume) | failed (retry or continue without verification)
```
```ts
type Attempt = { id:string; itemId?:string; startKey:PositionKey; objective:Objective; move:MoveRef;
  hintLevel:number; assisted:boolean; retryOf?:string; at:number };
type Verdict = { objectiveMet:boolean; repertoire?:'match'|'other'; engine:'best'|'good'|'inaccurate'|'mistake'|'blunder'|'unknown' };
type Response = { move?:MoveRef; source:'curated'|'engine'|'terminal'|'unavailable'; budget?:{ nodes:number }; chosenFor?:'strength'|'clarity' };
type Reveal = { verdict:Verdict; facts:Annotation[]; text:Text; line:MoveRef[]; better?:MoveRef[] };
type Request<T> = { requestId:number; key:PositionKey; payload:T };
```
Rules:
1. No arrows, evaluation bar, labels or coach text that give the answer before the move.
2. Accept reasonable alternatives. Report repertoire recall, objective success and engine strength separately.
3. The reply answers the learner's actual move: curated if verified, else strongest found within the declared node budget. Among near-equal replies choose the clearer one and say so. Never claim it is perfect.
4. Terminal positions (mate, stalemate, draw) show the outcome instead of a reply.
5. Show the resulting board first, then the reason. For errors show the exploit, the missed relation, then a better move and why.
6. Apply a result only if `requestId` and `key` are current. Cancel engine work on leave, undo or retry.
7. If verification is unavailable say "I cannot check this reply right now" and invent nothing.
8. Keep the first attempt; retries are separate and do not count as unaided.
9. Announce in order: your move, reply, verdict, reason. Reduced motion shows states without travel.
Use it in openings, traps, gambits, puzzles, strategy, endgames, drills, own mistakes, review, retrieval and coaching. Not in pure demonstrations. Never during independent competitive play.

Worked example (S05 to S07): position after 1.e4 e5 2.Bc4 Nc6 3.Qh5, Black to move. 3...Nf6 attacks the queen but ignores the threat: 4.Qxf7 is mate because only the king guards f7 and the c4 bishop guards the queen. Accept 3...g6 (chases the queen; after 4.Qf3 play 4...Nf6) and 3...Qe7.

## 14. Idea Lens and coach
Lens shows one idea at a time: attacks, defensive duties, forks, pins, discovered attacks, open files, weak pawns, candidates, loose pieces. Off during guesses and independent play. Lit squares come from the annotation's squares.

Layers: rules facts; engine evaluation; tactic check (short forcing line verified by search); positional detectors; curated knowledge; wording from templates. Each claim stores its evidence type. A tactic is named only when the line confirms it. A strategic claim needs a measurable change (for example more legal squares on the diagonal). Low confidence: "The engine prefers this; I do not have a clear human reason."

Ranking: mate, material, tactic, king safety, structure, activity. Show the top one; "More" shows the next.

Modes: after games and puzzles (key moments); in lessons after repeated errors or a long pause (offer, do not force); toggle button; training games may remind the concept; independent play is silent. Settings: off, after game only, lessons, all allowed.

Offline and deterministic by default. An optional model, off until consent, receives only verified facts and may rephrase. Reject output that mentions a move or square not in the facts or line, or a source not given, and use the template. Language models are known to misstate chess [8]. Keys are kept for the session only.

## 15. Personal game pipeline
Labels, additive on `games`: `ownership: 'mine'|'study'|'other'|'unsorted'`, `mySide?: 'w'|'b'`, `assisted: boolean`, `assistedPlies: number[]`, `source`, `timeControl?`, `playedAt?`, `tags[]`.
- App games are mine; plies after a hint, takeback or engine view are assisted.
- Imports match saved usernames (several allowed) and set side; unmatched ask once per batch "Whose games are these?"; pasted PGN is unsorted until chosen.
- Single and bulk relabel. UI names: My game, Study game, Someone else's, Unsorted.
- R-GM-1 Only mine, known side, unassisted plies create competency evidence, stats and cards. R-GM-2 Relabel or side change deletes that game's derived evidence and cards created solely from it, then rebuilds; user-made cards stay. Test it.

Steps: parse safely; quick pass on every ply with a fixed node budget (start 150k, tune); deeper pass on candidates (start 1.5M); tactic verification (a short forcing line of 2 to 3 own moves winning material or mating); classify; choose moments; write evidence. Runs in a worker, resumable, pausable, stops in background.

Win percent: `W = 50 + 50*(2/(1+exp(-0.00368208*cp))-1)`; keep existing grade names and thresholds. Key moment: loss of 10 or more points while 10 < W < 90, or missed mate. Show at most 3.

Causes and action: hanging piece (loose-pieces drill); missed capture (same); allowed or missed fork, pin, skewer (theme lesson); calculation (longer line puzzles); opening deviation (name the move, repertoire drill; a deviation that is sound is not an error); king safety or positional (strategy lesson); endgame technique (endgame position); time trouble only if clocks exist; otherwise "uncertain", shown but not counted. Each moment offers: try the move, see the explanation, rematch from the position (also mirrored colors) against a bot.


## 16. Training bots
| Bot | Behaviour | Success measure |
|---|---|---|
| Tactics | starts from positions containing the motif | motif found |
| Defender | punishes loose pieces | no piece left loose |
| Opening | follows the repertoire graph, then engine | reach the plan position |
| Endgame | engine or tablebase from a chosen class | result achieved |
| Club player | strength-limited with plausible errors | game played to end |
| Custom | user-chosen limits (no queens, pawns only) as legal start positions | user goal |

All moves are legal; no hidden rule bending; no claimed human strength without calibration. Keep existing profiles. After the game score the stated objective and offer one follow-up.

## 17. Position capture
Flow: camera, gallery or share sheet; find board and corners (manual corner drag available); perspective warp; classify squares on device; estimate orientation (user can flip); editable board with low-confidence squares ringed; user sets side to move, castling and en passant; validate; save as `imported position` with analyse, study, practise and play actions. Failure: go to manual editor or FEN entry. Never infer turn or castling from a picture.

Spike before building: compare candidate open projects (chesscog, Fenshot and others, names not verified here) for licence, model and training-data licence, size, accuracy on your own test set of 100 images (screenshots, books, real boards), time and memory on the F15. Ship only if screenshot square accuracy is at least 99% and whole-board correction takes under 30 seconds in most cases (targets). PDF pages arrive as images first.

## 18. Quality of life, in value order
P1: PGN and FEN import, export and share from board screens; session resume and autosave; search; bookmarks; arrows and circles (tap square circle, drag arrow, same gesture erases, undo, redo, clear, saved per position; knight drags draw an L); undo and redo in editors. P2: study collections; offline pre-download; diagram image share. Keep all existing customization: theme, board, pieces, sounds, haptics, animation speed, language, session length, coach level, left-handed action bar.

## 19. Engineering
### 19.1 Structure
`domain/` (pure chess and learning functions, no React or storage) | `engine/` (worker, UCI, scheduler) | `data/` (Dexie behind repository interfaces) | `content/` (packs) | `ui/` (tokens, components) | `features/`. Effects at the edges; `(state, event) -> (state, effects)` for lesson, explainer and game.

### 19.2 Engine
Verify the current binary. Stockfish WASM in a dedicated worker; assume no SharedArrayBuffer or threads unless cross-origin isolation is proven on the device. One instance per engine family, one command queue, `stop` then wait for `bestmove` before the next, request ids, restart on crash, `info` throttled to 3 to 5 per second. Fixed node budgets for grading. Keep Fairy-Stockfish for variants and the existing safety rule for unusual positions. A native engine plugin is considered only after measurements show WASM misses budgets; if built, target ARMv8.0 without dot product.

### 19.3 Performance budgets (Android 10, release build; report misses)
| Measure | Budget |
|---|---|
| Cold start to usable board | < 3 s |
| Tap to visible response / move shown | < 100 ms / < 100 ms |
| Frame rate while animating | at least 50 fps |
| Longest main-thread task during board use | < 50 ms |
| Quick engine reply | within 2 s (node budget, depth reported) |
| Analysis view | useful line within 2 s, stable within 10 s |
| Memory | < 500 MB total |
Depth 18 in 2 s or depth 25 in 10 s on a low-end phone with single-thread WASM is a hypothesis, probably false; measure and report depth, do not promise it. Low-power mode: smaller budgets, no background analysis. Tactics: split routes, load packs by index, virtualize lists, parse in workers, selective state subscriptions, no filters over the board, `touch-action: manipulation`.

### 19.4 Storage, migration, backup
- Additive Dexie versions only; test upgrade from every released schema with fixtures.
- WebView storage is best effort and can be lost [9]; calling `navigator.storage.persist()` is not a guarantee. localStorage is not a backup.
- Snapshots: after a session and before every migration, write compressed JSON with schema version, counts and SHA-256 to app-private storage through Capacitor Filesystem. Keep at least 3 generations; write to a temporary file then rename; skip if unchanged. Do not rely on an app-stop event.
- App-private files are removed by uninstall or "clear data". Offer export through the Android share or file picker (scoped storage) and remind after meaningful progress. Never claim automatic backups survive uninstall.
- Empty guard: keep an install marker outside IndexedDB (Capacitor Preferences) holding last counts. If the database is empty but the marker says it was not, and the user did not choose reset, show "Your data looks missing" with restore options. Verify checksum before and after; fall back to the older snapshot. Never overwrite a non-empty database without confirmation.
- Keep the existing backup envelope and import rules; old files must import. Secrets and tokens are excluded.

### 19.5 Security, privacy, licensing
No `eval`, remote code or injected HTML. Treat PGN, FEN, images and backups as hostile: size limits, parse in workers, render as text. Restrictive content security policy. Network only for features the user turns on. No analytics. Keep GPL-3.0-or-later and AGPL obligations for engines: publish corresponding source and notices. Record every asset and library licence in `NOTICES.md`.


## 20. Testing and release gates
| Area | Required tests |
|---|---|
| Chess | legality, castling, en passant, mate, stalemate, perft; every diagram matches its FEN |
| Arrows | 16 knight cases |
| Engine | cancel, stale result, crash restart, 100 rapid position changes, no extra workers |
| Explainer | good, bad and equivalent moves; terminal; reply chosen; analysis unavailable; stale; retry evidence; both orientations; no leak; announcement order |
| Lessons | correct and wrong path for every step type |
| FSRS | simulated decks; intervals grow on success, shrink on failure; logs replay to same state |
| Learning | checklist validator; hint fading; contrasting case present; delayed recall; unseen transfer item; scheduling separate from competency |
| Games | known PGN gives expected moments; mine to other removes evidence; rebuild is idempotent |
| Data | migrate every schema; kill during write; corrupt snapshot; empty guard; export then import equality |
| Capture | test image set; no assumed turn or castling |
| Accessibility | TalkBack: move, lesson, puzzle; 200% text; contrast; safe areas |
| Performance | budgets on a physical Android 10 device with traces |

Release gates: parity ledger complete; content counts not lower; no data loss in migration tests; accessibility core flows pass; budgets measured and accepted; licences recorded; rights issues shown to the owner; signed with the same key; owner approval.

## 21. Research register
| # | Source | Used for | Limits |
|---|---|---|---|
| 1 | Dunlosky et al. 2013, https://scholars.duke.edu/publication/954654 | practice testing and spacing high utility; interleaving, self-explanation moderate | general education, not chess |
| 2 | Rawson and Dunlosky 2022, https://journals.sagepub.com/doi/full/10.1177/09637214221100484 | successive relearning | mostly verbal course material |
| 3 | Review citing Brunmair and Richter 2019, https://pmc.ncbi.nlm.nih.gov/articles/PMC10950551 | interleaving average effect with high variation; spacing and retrieval | heterogeneous tasks |
| 4 | Charness et al. 2005, https://clinica.ispa.pt/sites/default/files/11_-_the_role_of_dp_in_chess_expertise.pdf | serious solitary study matters in chess | observational, self-report |
| 5 | Southwick et al. 2026, https://journals.sagepub.com/doi/10.1177/09567976261452568 | deliberate practice more efficient than play | observational; only search summary read |
| 6 | Wilson et al. 2019, https://pmc.ncbi.nlm.nih.gov/articles/PMC6831579 | difficulty heuristic | binary classification models |
| 7 | FSRS project, https://github.com/open-spaced-repetition/fsrs4anki/wiki/ABC-of-FSRS ; library https://open-spaced-repetition.github.io/ts-fsrs | scheduler; 20 to 30% fewer reviews claim | developer claim, flashcards |
| 8 | https://arxiv.org/pdf/2608.04240 | language models misstate chess commentary | preprint; search summary read |
| 9 | MDN, https://developer.mozilla.org/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria | browser storage is best effort | WebView behaviour must be tested |

Not opened in this revision, verify before relying: WCAG 2.2 (w3.org/TR/WCAG22), Material touch target guidance, Chase and Simon 1973 and Gobet's work on chess pattern memory, board recognition projects, font and piece licences. Inherited claims about user complaints on other apps are dropped as unsupported.

## 22. Decision register
| ID | Decision | Why | Revisit |
|---|---|---|---|
| D-01 | Capacitor web UI, no native rewrite | owner | budgets cannot be met |
| D-02 | Spotlight direction | owner feedback | owner |
| D-03 | Today, Learn, Play, Review, Me | task-based | first usability test |
| D-04 | FSRS for recall only | keeps understanding separate | never silently |
| D-05 | No single mastery or invented rating | honesty | none |
| D-06 | WASM engine first | measure before plugin | P7 data |
| D-07 | Catalan, Caro-Kann, QGD first | requested | owner |
| D-08 | API 29 minimum | requested | if a test phone is older |
| D-09 | Flag, never delete | owner | rights holder demand |
| D-10 | Deterministic coach by default | offline, truthful | none |

## 23. Roadmap and tickets
Every ticket: goal, prerequisites, discovery, behaviour, accept, tests, evidence, rollback, size (S under half a day, M one day; split anything larger). Default evidence: command output, test names, before and after screenshot at 360x640. Default rollback: revert the commit; data tickets also restore the pre-migration snapshot. Gate: owner tries the APK; independent work continues.

| Ticket | Goal and behaviour (user story) | Prereq; discover | Accept and tests | Size |
|---|---|---|---|---|
| T-001 | As owner I see every feature listed | none; router, data folders | ROUTEMAP and LEDGER cover all routes; inventory test | M |
| T-002 | Baseline: start, tap, frames, engine time, sizes | T-001; package.json, engine folder | PERF.md with method and numbers | M |
| T-003 | Content validator report | T-001; content files | counts of legal, flagged; test on a bad fixture | M |
| GATE A | owner sees screenshots, numbers, flags | | | |
| T-010 | Data safety: snapshots, checksum, empty guard | T-001; db schema, backup code | restore tests; kill test | M |
| T-011 | Additive ownership fields and relabel rebuild | T-010 | R-GM tests | M |
| T-012 | Engine bridge: queue, cancel, throttle | T-002 | stress test | M |
| T-013 | Board component with L arrows and spotlight | T-001; board code | 16 arrow cases; screenshot both orientations | M |
| T-014 | Fix worst two measured delays | T-002 | before and after numbers | M |
| T-020 | Tokens, fonts, contrast test | GATE A | contrast test | M |
| T-021 | Buttons, cards, rows, sheet, states | T-020 | component tests; TalkBack labels | M |
| T-022 | Five tabs, redirects, back behaviour | T-021 | every old route reachable; e2e | M |
| T-023 | Brand assets and adaptive icon from A01 to A03 | T-020 | mask screenshots | S |
| T-024 | Today and Lesson screens | T-021, T-013 | match S01 to S03 in both themes | M |
| GATE B | look and feel on phone | | | |
| T-030 | Explainer state machine, pure | T-012 | section 20 explainer tests | M |
| T-031 | Explainer UI S05 to S07 | T-030, T-021 | no-leak and announcement tests | M |
| T-032 | Lesson schema and loose-pieces lesson end to end | T-031, T-003 | correct and wrong paths | M |
| T-033 | ts-fsrs cards and SM-2 migration | T-010 | simulation; old data intact | M |
| GATE C | one concept learned end to end | | | |
| T-040 | Game analysis worker and causes | T-011, T-012 | fixture PGNs | M |
| T-041 | Review list and moments | T-040 | badges; relabel updates | M |
| GATE D | own game reviewed | | | |
| T-050 | Evidence log and competency metrics | T-033, T-040 | rebuild idempotent | M |
| T-051 | Planner and Today session, 3 and 10 minutes | T-050 | deterministic tests; reasons shown | M |
| T-052 | Progress screen | T-050 | counts shown; hidden under 5 | S |
| T-060 | Opening graph and atlas | T-003, T-030 | transposition test | M |
| T-061 | Catalan slice with Plan Lab | T-060 | validator; owner review | M |
| T-062 | Caro-Kann slice | T-061 | same | M |
| T-063 | QGD slice | T-061 | same | M |
| T-064 | Migrate all other openings and traps, one pack per ticket copy | T-061 | counts unchanged | M each |
| GATE E | openings on phone | | | |
| T-070 | Coach templates and lens across puzzles, analysis | T-030, T-050 | claim-evidence tests | M |
| T-071 | Optional model rephrasing with rejection filter | T-070 | hostile output fixtures | M |
| T-072 | Training bots objectives | T-012, T-050 | objective scoring | M |
| T-080 | Capture spike and decision | GATE E | test-set report | M |
| T-081 | Capture correction flow | T-080 | S11; no inferred turn | M |
| T-082 | Draw tool, share, bookmarks, search, resume | T-013, T-022 | tests per item | M each |
| T-090 | Remaining screens to the system | GATE E | no route left in old style | M each |
| T-091 | Accessibility audit | T-090 | checklist passed | M |
| T-092 | Performance and bundle pass | T-090 | budgets table filled | M |
| T-100 | Release: migration, restore, notices, same signing, rights report | all | release gates | M |

Order: P0 001-003, P1 010-014, P2 020-024, P3 030-033, P4 040-041, P5 050-052, P6 060-064, P7 070-072, P8 080-082, P9 090-092, release 100.


## 24. Agent instructions and templates
Create `AGENTS.md` pointer (keep existing content): "Read docs/agent/MASTER.md by section, then NEXT.md."

Work rules: inspect before editing; check `git status` and keep the user's uncommitted work; one ticket at a time; test new behaviour; never weaken or skip a test; commit named files with evidence; no force-push; no `git add -A`; no new paid service; no destructive or data-losing step without the owner; if blocked after 3 tries write the blocker and take an independent ticket; conserve context by grepping and reading ranges; update PROGRESS and NEXT after every ticket.

```text
PROGRESS.md
| date | ticket | status (DONE/NOT DONE/BLOCKED) | commit | evidence | notes |

NEXT.md
Ticket: T-___   Step: ___   Branch: ___   Last green: ___
Resume by: (one command or file)   Waiting for owner: (none or exact action)

VERIFICATION.md
| requirement or ticket | test or manual check | device | result | date |

DECISIONS.md
D-__: decision | evidence | alternatives | risk | revisit trigger
```

## 25. Adversarial review
| Reviewer question | Weakness found | Response |
|---|---|---|
| Designer: does ink and shadow tire the eye? | on every element it would | primary and hero only |
| Designer: does dimming hurt legibility? | yes if strong | proposed dim values to verify on the phone, toggle, never in play |
| Teacher: is a three-tap hint ladder too easy to abuse? | yes | level recorded; reveal counts as failure |
| Teacher: will "why" text overwhelm beginners? | yes | two sentences, one idea, More on demand |
| Teacher: are opening ideas here authoritative? | no | seeds need expert review |
| Developer: auto backup on app stop | unreliable on Android | snapshot after sessions and before migrations |
| Developer: restore on empty database | could undo a deliberate reset | marker plus confirmation |
| Developer: depth targets | likely unrealistic | hypotheses, node budgets |
| Developer: scope | very large | vertical slices and gates; capture last |
| Privacy: optional model | could leak positions | off until consent |

Open risks: content rights; API 29 excluding an owner phone; nothing in this file has been implemented or tested in the app; mockups are static and use text piece glyphs, production uses the repository piece set.
