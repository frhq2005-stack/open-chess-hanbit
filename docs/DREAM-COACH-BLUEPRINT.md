# Hanbit Chess Personal Coach Ecosystem Blueprint

This blueprint is a ready-to-save Markdown specification (`docs/DREAM-COACH-BLUEPRINT.md`) designed for your OpenCode agent ("Iceman") working on `frhq2005-stack/open-chess-hanbit` (branch `web/best`, `v0.16.1`, audited December 28, 2026). Save this file into `docs/` and drop the concise `AGENTS.md` template from Section 8 at your repository root so OpenCode loads the right rules via progressive disclosure without blowing its context budget.

Hanbit Chess already has a strong offline-first React 19 + Capacitor foundation, customizable Chessground boards, a working local Stockfish engine, and 14,919 passing content-integrity checks. Turning it into a cohesive personal chess coach does not require rewriting the app from scratch. It requires fixing three concrete bottlenecks first—narrow-screen button overflow, fragmented mobile navigation, and shallow 2-node opening packs—then uniting every existing feature into one closed loop where your real games detect opening leaks, deep Polyglot-backed trees carry you into the middlegame, FSRS schedules spaced repetition drills, Stockfish reviews moves using published Win% math, and gamification tracks real-game proof rather than empty XP.

Because this app is strictly for your personal use, Iceman should skip scraping proprietary sites (such as Ochess's SPA) and instead ingest open, downloadable chess datasets locally—delivering deeper opening coverage and instant offline lookups free from public API rate limits.

---

## 1. Current Baseline Audit and Immediate Stabilization

Before building new capabilities, Iceman must work from the exact baseline documented in `docs/APP-REPORT.md`.

### Existing Architecture and Content Inventory

| Layer | Current Implementation | Status & Notes |
| --- | --- | --- |
| **UI & Routing** | React 19, React Router 7, Tailwind CSS 4 (`src/styles.css`), Phosphor icons | Active; routes defined in `src/ui/routes.ts` |
| **Board & Rules** | `@lichess-org/chessground` + `chess.js` | Supports premoves, promotions, eval bar, draw brush, L-path knight arrows, spotlight dimming |
| **Engine** | Local Stockfish at `public/stockfish/` | UI evaluations throttled to 250 ms (tested in `src/engine/throttle.test.ts`) |
| **State & Storage** | Zustand (`src/settings.ts`) + Dexie / IndexedDB (`src/db/*`) | Local-first; optional sync and Lichess API token integration exist in code |
| **Build & Mobile** | Vite (`npm run build`), TypeScript (`npx tsc -b --noEmit`), Capacitor Android (`scripts/make-apk.sh`), Vitest | Debug APKs supported; i18n via `i18next` (`en.json`, `es.json`) |
| **Opening Packs** | 55 JSON files in `public/opening-packs/` | 52 entries in `public/data/opening-catalog.json` (3 extra packs sit outside catalog loading) |
| **Traps / Endgames / Lessons** | 332 traps (`public/data/traps.json`), 26 endgames, 16 static lessons (`lessonData.ts`) | `scripts/content-report.mjs`: **0 errors across 14,919 checks** |
| **Other Data Files** | `endgame-puzzles.json`, `middlegame-puzzles.json`, `opening-coverage.json`, `openings.json`, `chessreps.json`, `public/data/puzzles/` | Ready to connect into the unified coaching loop |

### P0 Stabilization Checklist (Execute First)

Run these targeted fixes before adding new systems so every subsequent feature lands on a stable mobile shell:

1. **Fix `.btn` overflow on narrow viewports (320px–360px):** Currently, `.btn` enforces `white-space: nowrap`, so long chapter titles and localized labels inside opening and trap lesson pages overflow 360px screens. Update `.btn` to allow text wrapping (`white-space: normal`, `max-width: 100%`, `min-width: 0`, `overflow-wrap: anywhere`) with tighter padding on small screens, reserving single-line truncation strictly for compact chips and bottom-tab labels.
2. **Eliminate horizontal scroll on opening study details:** Audit `/openings/lesson/:packId`, `/traps/:trapId`, and opening detail views at 320px and 360x640 viewports to confirm SAN move lists wrap cleanly and no nested flex child forces horizontal scroll.
3. **Reconcile the 3 orphaned opening packs:** Compare all 55 files in `public/opening-packs/` against the 52 entries in `public/data/opening-catalog.json`, then either register the 3 extra packs with valid file sizes and SHA-256 hashes (matching `packCatalog.ts` verification) or explicitly document their exclusion.
4. **Stop noisy JSON diffs:** Emit deterministic pretty-printed JSON during pack enrichment instead of compact single-line rewrites so repository diffs remain readable.
5. **Preserve the compact `LessonLayout.tsx` invariant:** Keep the `100dvh` flex-column layout with board dimensions clamped to `min(100vw - 1rem, 100dvh - 260px)` so the instruction panel scrolls independently and primary action buttons stay pinned in the thumb zone.

---

## 2. Information Architecture, Navigation and Ecosystem Unification

Currently, removing the "More" tab from the 5-tab mobile navigation (`Today`, `Learn`, `Play`, `Review`, `Me`) left major sub-screens—Openings, Endgames, Traps, Puzzles, Analysis, Import, Curriculum, Variants, League, and Settings—reachable mainly by scrolling to a "More" links section inside the Me/Profile page. That creates unnecessary friction for core daily workflows.

### Redesigned 5-Tab Thumb-Zone Hub Architecture

Keep **exactly 5 primary bottom-navigation tabs** for comfortable one-handed reach, renaming `Learn` to `Study` and turning every tab into a **hub with pinned top segmented pills** so every active route in `src/ui/routes.ts` sits within 1–2 taps.

| Primary Tab | Route | Hub Role | Pinned Sub-Destinations (Top Segmented Pills / Quick Actions) |
| --- | --- | --- | --- |
| **Today** | `/` | Daily Coach Command Center | Daily 3-Step Plan (due FSRS review + weakest opening line + linked middlegame/tactical puzzle), Continue card, humane Streak & Real-Game Proof widget, Chess Story summary |
| **Study** | `/lessons` | Structured Learning Library | **Openings** (`/openings`, `/openings/trainer/:color`, `/openings/lesson/:packId`), **Traps** (`/traps`), **Endgames** (`/endgames`), **Path** (`/curriculum`, `/lessons/:id`), **Middlegames** (`/middlegame/:puzzleId`) |
| **Play** | `/play` | Practice, Sparring & Lab | **Bots** (`/play/bot/:botId`, `/league`), **Local 2P** (`/play/local`), **Opening Arena** (sparring seeded from a chosen repertoire line), **Variants** (`/variants`), **Clones** (`/clones`) |
| **Review** | `/games` | Analysis, Puzzles & Diagnostics | **My Games** (`/games`, `/review/:id`), **Analysis Board** (`/analysis` with offline Polyglot Explorer), **Puzzles** (`/puzzles`, `/puzzles/rated`, `/puzzles/daily`, `/puzzles/rush/:mode`, `/puzzles/mistakes`), **Import** (`/import`) |
| **Me** | `/profile` | Personal Identity & Settings | Rating history/charts, Style Archetype Match (16 legends), Medal Shelf, Training Goals (`/goals`, `/training`), **Settings** gear pinned top-right (`/settings`) |

Contextual header shortcuts reinforce reachability across modes: every game review and opening lesson should include a 1-tap icon to jump into `/analysis` at the exact current FEN, and every trap or middlegame puzzle should link back to its parent opening card.

### Distilling Every Inspiration into One Cohesive Ecosystem

Rather than bolting on disconnected clones, each inspiration owns one distinct mechanic inside Hanbit Chess:

| Inspiration | Mechanic Adopted in Hanbit Chess | Integration Point & Evidence Caveat |
| --- | --- | --- |
| **Ochess.app** | Rating-bucketed opening courses (`1400`–`2200+`), custom personal move-tree **Labs**, hiding unplayed lines, and automatic scanning of imported games to find where play drifts from theory | Powers `/openings/trainer/:color` and editable Dexie repertoire trees |
| **Chessreps** | Six training modes: **Learn**, **Practice** (spaced repetition), **Drill** (clean-line streak), **Time** (60-second clock with bonus seconds), **Puzzles** (from the studied opening), and **Arena** (playing lines against rating-realistic replies) | Replaces static pack replay inside `/openings/lesson/:packId` and bridges directly into `/play` |
| **King Takes King** | **"Your Chess Story"** (biggest rating leaks, nemesis opening, matching your play to 16 chess legends such as Tal, Carlsen, Kasparov, or Petrosian) and **"Proof, Not Streaks"** (a roadmap step completes only when real games stop repeating the mistake) | Powers `/games` diagnostics, `/profile` identity card, and `/` Today goal checks |
| **Chess.com** | Move classification vocabulary (`Brilliant`, `Great`, `Best`, `Excellent`, `Good`, `Book`, `Inaccuracy`, `Mistake`, `Miss`, `Blunder`), plain-language coach bubbles, and retry-your-mistake flows | Chess.com does not publish its accuracy formula; Hanbit uses Lichess's published math (Section 6) |
| **Take Take Take** | Expressive post-game **Medals** rewarding *how* you play (`Brilliant Move`, `Comeback`, `Never Resign`), plain-English key-moment summaries, and structured bot progression (6 worlds × 10 levels) | Powers `/review/:id` celebration cards and `/play/bot/:botId` tiers |
| **Duolingo** | Bite-sized 3–5 minute sessions, friendly microcopy, visual progress bars, and habit cues | Powers `/` Today and `/curriculum`—with anti-burnout safeguards (Section 7) |
| **365Chess / Lichess** | Database/explorer browsing with win/draw/loss bars, average ratings, game counts, and transposition-aware position lookup | A forum listing notes 365Chess holds ~4M games, but public docs do not detail its internal tree UI; Hanbit models its explorer UX directly on Lichess's documented design |

### The Closed-Loop Data Bus

To make every screen feel like one connected ecosystem, extend Dexie (`src/db/*`) with shared relational keys (`eco`, `fenKey`, `openingPackId`, `sourceGameId`, `fsrsCardId`). Whenever you finish a bot game (`/play/bot/:botId`) or import a PGN (`/import`), the post-game review (`/review/:id`) should automatically feed any opening deviation or error with a Win% drop ≥ 10 points into three places: a retry item inside `/puzzles/mistakes`, a highlighted leak indicator on the matching card in `/openings`, and a scheduled FSRS review card linked to that `openingPackId`. Conversely, every opening card should expose unified pills for **Theory** (mastery %), **Traps** (linked entries from `traps.json` sharing the same ECO/FEN prefix), **Puzzles** (tactics arising right after the opening exits into the middlegame), and **Spar** (1-tap launch into `/play` seeded with that position). Phase-tagged mistakes from endgames automatically pull up the matching drill from the 26 existing endgames on the `/` Today hub.

---

## 3. Design System, Typography and Motion Language

Hanbit Chess already features a cohesive dark-first warm/navy "Workshop" identity (`2.5px` borders, hard `4px` shadows, press-down button transforms). Keep that tactile character—it stands out cleanly from generic rounded cards—while tightening contrast, hierarchy, and typographic polish.

### Core Visual Tokens (`src/styles.css`)

Keep the existing brand tokens and separate semantic status colors strictly from decorative chrome:

| Token Role | Hex / Value | Usage Rule |
| --- | --- | --- |
| `--bg-canvas` | `#191C33` | App background shell (existing Hanbit navy) |
| `--bg-panel` | `#262A48` | Primary cards, modals, move panels (`2.5px` border, `4px` hard shadow) |
| `--bg-panel-elevated` | `#30355B` | Active move rows, selected repertoire branch, sticky headers |
| `--text-primary` | `#FFFCF5` | Warm off-white primary copy |
| `--text-muted` | `#A9B0D0` | Secondary metadata, ECO codes, ply counts, hints |
| `--accent-primary` | `#3560DA` | Primary CTA button (max one primary per view) |
| `--accent-sun` | `#FFC93C` | Streaks, milestones, golden coach callouts |
| `--accent-danger` | `#FF5A36` | Destructive actions, urgent due-review badges |
| `--border-workshop` | `2.5px solid #101326` | Crisp tactile edge separating layers |
| `--shadow-workshop` | `0 4px 0 #101326` | Hard bottom shadow; collapses to `0 1px 0` + `translateY(3px)` on `:active` |

### Typography Pairing and Scale

Bundle **Plus Jakarta Sans** (weights 400, 500, 600, 700, 800) locally for geometric, welcoming headings, UI labels, and plain-language coach commentary. Pair it with **JetBrains Mono** using `font-variant-numeric: tabular-nums` exclusively for SAN move notation, engine evaluations (`+1.42`, `M3`), timers, ratings, win/draw/loss percentages, and accuracy metrics so numbers never shift horizontally during live Stockfish ticks or 60-second Time drills.

| Role | Family | Size / Line-Height / Tracking | Weight |
| --- | --- | --- | --- |
| Hero / Screen Title | Plus Jakarta Sans | `24px / 32px / -0.02em` | 700 |
| Card / Section Heading | Plus Jakarta Sans | `18px / 28px / -0.01em` | 600 |
| UI Body / Coach Note | Plus Jakarta Sans | `14px / 20px / 0` | 400 |
| Button / Tab / Pill | Plus Jakarta Sans | `13px / 18px / 0` | 600 |
| Micro Label / Badge | Plus Jakarta Sans | `12px / 16px / 0.02em` | 500 |
| SAN Moves, Eval, Timers | JetBrains Mono (`tabular-nums`) | `13px–14px / 20px / 0` | 500–600 |

### Board, Pieces and Move Classification Colors

Preserve all board customization already shipped in `src/settings.ts`: 7 board themes (`purple` default, `hanbit`, `walnut`, `green`, `brown`, `blue`, `gray`), 9 piece sets (`staunty` default, `fresca`, `tatiana`, `maestro`, `california`, `cardinal`, `gioco`, `chessnut`, `cburnett`), Learn-mode spotlight dimming, and high-visibility drawing colors (Green `#00E676`, Red `#FF1744`, Blue `#00B0FF`, Yellow `#FFEA00`).

For post-game reviews and arrows (drawn beneath score pills and badges so ratings remain readable), apply a distinct semantic classification palette:

| Classification | Symbol | Visual Role |
| --- | --- | --- |
| **Brilliant** | `!!` | Cyan (`#00D8FF` family) — sound sacrifice |
| **Great** | `!` | Cobalt/Sky Blue — only strong move preserving an advantage or saving the game |
| **Best** | `★` | Emerald Green — engine's #1 choice (or tied top score) |
| **Excellent / Good** | `✓` | Muted Green / Sage — minimal Win% loss |
| **Book** | `📖` | Warm Amber/Tan — matches known opening tree / Polyglot book |
| **Inaccuracy** | `?!` | Gold/Yellow (`#FFC93C`) — moderate Win% drop |
| **Mistake** | `?` | Orange — significant Win% drop |
| **Miss** | `×` | Coral/Salmon — missed tactic or forced mate |
| **Blunder** | `??` | Bright Red (`#FF5A36` / `#FF1744`) — severe Win% drop or allowed forced mate |

### Motion Rules

Animate only `transform` and `opacity` to keep Android WebView/Capacitor smooth. Tie every transition to a user action (piece snap, press-down feedback, medal pop, bottom-sheet reveal), respect `prefers-reduced-motion`, and expose a "Reduce animations" setting.

### Catalogue Categorization and Grouping

Transform `/openings` from a flat list into collapsible ECO-volume families paired with instant filter chips (`All`, `White`, `Black`, `My Repertoire`, `Has Leaks`, and rating bands `~1400`, `~1600`, `~1800`, `~2000`, `2200+`):

| ECO Volume | Family Focus | Representative Repertoire Openings |
| --- | --- | --- |
| **A** | Flank & Irregular | English, Réti, Benoni, Benko, Dutch, Bird |
| **B** | Semi-Open 1.e4 | Sicilian (Najdorf, Dragon, Accelerated Dragon, Closed), Caro-Kann, Scandinavian, Pirc, Modern, Alekhine |
| **C** | Open 1.e4 & French | Italian (Giuoco Piano/Pianissimo), Ruy Lopez, Scotch, Four Knights, Vienna, King's Gambit, Philidor, Petroff, French Defense |
| **D** | Closed 1.d4 d5 | Queen's Gambit (Accepted/Declined), Slav/Semi-Slav, Grünfeld, London System |
| **E** | Indian 1.d4 Nf6 | King's Indian, Nimzo-Indian, Queen's Indian, Bogo-Indian, Catalan |

Each opening card displays its Color badge, ECO code, total games and Win/Draw/Loss distribution bar (e.g., `49% / 4% / 46%`), depth indicator (`12 moves • Middlegame Ready` vs. `2 moves • Stub`), mastery ring, and direct chips for linked Traps and Puzzles.

---

## 4. Deep Opening Architecture and Middlegame Pipeline

The most critical content weakness in `docs/APP-REPORT.md` is shallow opening depth: core packs such as `french-defense`, `royal-english`, and `sicilian-defense` currently contain only **2 nodes total**. To carry you cleanly into the middlegame, main lines should target **10–16 moves (20–32 plies)** and practical sidelines/trap refutations **6–10 moves (12–20 plies)**, stopping where theory ends or sample frequency drops off.

### Open Data Sources for a Local-First Personal Build

Avoid relying on live calls to `https://explorer.lichess.ovh/lichess` during normal app play: Lichess rate-limits API usage (users have reported HTTP 429 errors even from fresh IPs/devices), and `/player` requires queued server-side indexing. Instead, run an offline build script on your PC to ingest these public datasets and bundle compact, pre-indexed assets inside Hanbit Chess:

| Dataset | Format & Scale | Exact Role in Hanbit Chess |
| --- | --- | --- |
| **`lichess-org/chess-openings`** (CC0) | `a.tsv`–`e.tsv` / Parquet (`eco`, `name`, `pgn`, `uci`, `epd`) | Canonical ECO classification, transposition-safe naming across move orders, and catalogue grouping |
| **Lichess Elite Database** (`database.nikonoel.fr`) | Monthly PGNs (`2400+ vs 2200+`, narrowed to `2500+ vs 2300+` from Dec 2021, no bullet; historical `.7z` 582 MB, recent monthly zips ~62–95 MB) | Strong human mainlines, candidate move weights, and modern opening-to-middlegame plans |
| **Lichess Open Database** (`database.lichess.org`) | Monthly `.pgn.zst` (billions of rated games across all levels) | Rating-bucketed opponent replies (`1400`, `1600`, `1800`, `2000`, `2200+`) matching what real players at your level actually play |
| **Lichess Cloud Evaluations** (`lichess_db_eval.jsonl.zst`, CC0) | Compressed JSONL (one position per line: `fen`, `evals` with `depth`, `knodes`, `pvs`) | Pre-computed high-depth Stockfish evaluations (filter e.g. `--min-depth 20`) to verify repertoire soundness and punish traps |
| **Lichess Puzzle Database** (`lichess_db_puzzle.csv.zst`) | CSV with `PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags,DailyDate` | Links real middlegame tactical puzzles directly to every opening pack via `OpeningTags` |
| **Caissabase / TWIC** | Caissabase (~4.27M open-source games per community listing) & TWIC (free weekly OTB tournament archives) | Master game references, historical tabiyas, and recent grandmaster games |

### Compact Binary Opening Book: Polyglot `.bin`

To enable instant transposition-aware lookups across hundreds of thousands of positions offline inside Capacitor (binary-searching 130,000+ moves from a 2 MB file in under a millisecond), bundle a Polyglot `.bin` book alongside your curated JSON packs.

Each Polyglot record is a fixed **16-byte big-endian entry** sorted by key, enabling O(log₂ N) binary search (at most 20 steps for 1,000,000 entries):

| Byte Offset | Field | Type | Details |
| --- | --- | --- | --- |
| `0x00–0x07` | `key` | `uint64` (BE) | 64-bit Polyglot Zobrist position hash |
| `0x08–0x09` | `move` | `uint16` (BE) | Bitfield: `toFile` (`0..2`), `toRank` (`3..5`), `fromFile` (`6..8`), `fromRank` (`9..11`), `promotion` (`12..14`; `0=none, 1=N, 2=B, 3=R, 4=Q`), bit `15=0` |
| `0x0A–0x0B` | `weight` | `uint16` (BE) | Move popularity / frequency weight |
| `0x0C–0x0F` | `learn` | `uint32` (BE) | Metadata / personal learning field (usually `0`) |

For board state $B$, the 64-bit Polyglot Zobrist hash is:

$$H(B) = \left(\bigoplus_{(p,s) \in B} Z_{\mathrm{piece}}(p, s)\right) \oplus Z_{\mathrm{castle}} \oplus Z_{\mathrm{ep}} \oplus Z_{\mathrm{turn}}$$

Because XOR is order-independent, reaching the same position via `1. c4 e6 2. d4 Nf6` or `1. d4 Nf6 2. c4 e6` produces the identical hash, so transpositions work automatically. **Critical implementation gotcha:** only XOR the en passant file hash when an *enemy pawn is actually adjacent and ready to capture*; hashing the raw FEN en passant square whenever a pawn advances two squares will break roughly half of lookups.

Weighted move selection for rating-realistic trainer and bot replies uses:

$$P(m_i) = \frac{w_i}{\sum_{j=1}^{k} w_j}$$

where $w_i$ is the unsigned 16-bit weight across $k$ candidate book moves. Use the documented encoding test vector `e2e4` = `0x031C` as your first Vitest unit test.

### Build-Time Opening Depth Pipeline (`scripts/build-deep-openings.mjs`)

Direct Iceman to write a reproducible offline pipeline upgrading every shallow pack (starting with `french-defense`, `royal-english`, and `sicilian-defense`) in six sequential steps:

1. **Ingest ECO Spine:** Load `a.tsv`–`e.tsv` from `lichess-org/chess-openings` to seed canonical move orders, names, and EPD keys for every opening family.
2. **Expand Trees to Middlegame Depth:** Stream Lichess Elite and rating-bucketed Lichess PGNs (e.g., via `pgn-extract` or Node stream parsing) and recursively expand each pack using frequency pruning (keep opponent replies occurring in ≥ 5% of games at the target rating band, or top 3 replies) with depth targets of 10–12 moves minimum on main lines and a cap around 16–18 moves (or minimum sample size N ≥ 30 games).
3. **Evaluate and Validate Lines:** Match nodes against `lichess_db_eval.jsonl.zst` (filtering e.g. `--min-depth 20`). Select sound high-scoring continuations for your repertoire side while keeping the most common practical opponent mistakes so the trainer teaches you how to punish them. Run local Stockfish only on uncovered branch tips.
4. **Embed Middlegame Transition Puzzles:** Scan `lichess_db_puzzle.csv.zst` on the `OpeningTags` column to attach 15–30 tactical middlegame puzzles to every opening pack.
5. **Attach Grounded Annotations:** Replace generic filler text with concrete metadata (`winRate`, `drawRate`, `lossRate`, `cpEval`, `transpositionName`, `isTrap`, `sampleCount`) plus deterministic explanations derived from actual board evidence (pins, forks, captures, threats, undefended pieces, castling).
6. **Compile and Verify:** Output pretty-printed JSON packs plus `public/books/elite.bin` (and optional club-level `.bin` books), refresh SHA-256 hashes and file sizes in `public/data/opening-catalog.json`, and require **0 errors** from `node scripts/content-report.mjs`.

---

## 5. Spaced Repetition Core: Upgrading to FSRS

Replace simple interval counters or static SM-2 formulas with **FSRS (Free Spaced Repetition Scheduler)** using the MIT-licensed TypeScript package `ts-fsrs` (v6 supports FSRS-3 through FSRS-7).

### Evidence and Honest Tradeoffs: FSRS vs. SM-2

In a benchmark run by the FSRS developers across roughly 350 million Anki reviews (9,999 collections), FSRS outperformed both original SM-2 and Anki's SM-2 variant across all three accuracy metrics—FSRS-6 with recency weighting achieved lower log loss than Anki's SM-2 variant for 99.5% of collections. FSRS documentation reports 20–30% fewer reviews for the same retention target, though that figure comes from **simulations rather than a controlled human learner study**. Technically, FSRS is superior for long-term training because it tracks three independent memory parameters—**Difficulty**, **Stability**, and **Retrievability**—and lets you tune `desiredRetention` directly (90% default; workload rises steeply above 90% and can become overwhelming above 97%). Crucially, persist every single review log (`revlog`) in Dexie from day one, because you cannot reconstruct review history later to fit personal FSRS weights if you store only current intervals.

### TypeScript Integration Pattern (`src/features/openings/srs.ts`)

```ts
import { DefaultScheduler, Rating, type Card, type Revlog } from 'ts-fsrs';

// Verify exact options signature against the installed ts-fsrs v6+ package types.
export const chessSrs = DefaultScheduler({
  desiredRetention: 0.9,
  enableShortTerm: true,
  maximumInterval: 365,
});

export function createMoveCard(now = new Date()): Card {
  return chessSrs.newCard({ now });
}

export function recordDrillOutcome(
  card: Card,
  outcome: 'wrong' | 'hint' | 'clean' | 'fast',
  now = new Date()
): { card: Card; revlog: Revlog } {
  const gradeMap = {
    wrong: Rating.Again,
    hint: Rating.Hard,
    clean: Rating.Good,
    fast: Rating.Easy,
  } as const;

  return chessSrs.review({ card, grade: gradeMap[outcome], now });
}
```

*(Note: `preview({ card, now })` returns upcoming interval previews for all four ratings, and `review()` returns immutable `card` and `revlog` objects to persist together.)*

### Zero-Friction Automatic Grading

Avoid forcing four Anki rating buttons after every chess move. Map board performance automatically to FSRS grades (with an optional subtle override):

| Board Performance | FSRS Rating | Scheduling Behavior |
| --- | --- | --- |
| Wrong move or blunder | `Rating.Again` | Re-queues for immediate retry inside the same session |
| Used Hint, takeback, or slow hesitation (> 2× median time) | `Rating.Hard` | Shortens next review interval |
| Correct move on first try within normal time | `Rating.Good` | Standard FSRS interval growth |
| Instant confident recall (< 4 s or clean multi-move line) | `Rating.Easy` | Boosts stability for longer spacing |

Feed opening branch nodes, trap responses (`traps.json`), core endgame positions, and personal game-blunder retries (`/puzzles/mistakes`) into this **single unified FSRS queue**.

---

## 6. Game Review, Engine Grading and Humanized Coach Logic

To deliver rich, honest post-game reviews offline inside Capacitor, replace raw centipawn drops with **Lichess's published Win% and Accuracy% formulas**. Raw centipawn loss is misleading because losing 300 cp in an equal position destroys the game, whereas losing 300 cp when already completely winning barely shifts the outcome.

### Exact Evaluation Math

First, clamp Stockfish centipawn evaluations to `[-1500, +1500]` (mapping forced mates to `100%` or `0%`), then compute winning chance (`Win%`):

$$\mathrm{Win\%}(cp) = 50 + 50 \cdot \left(\frac{2}{1 + e^{-0.00368208 \cdot cp}} - 1\right)$$

Compute move accuracy from the drop in winning chance (Δ = Win% before − Win% after, both from the mover's perspective):

$$\mathrm{Accuracy\%}(\Delta) = 103.1668 \cdot e^{-0.04354 \cdot \Delta} - 3.1669$$

**Unit-test vector:** Going from `+1.00` (`cp = 100`, `Win% = 59.1%`) to `-0.50` (`cp = -50`, `Win% = 45.4%`) yields Δ = `13.7` points and `Accuracy% = 53.7%`.

**Game accuracy aggregation:** Following Lichess's published approach, divide the game into sliding windows, compute the standard deviation of `Win%` in each window (volatility), calculate both the **volatility-weighted mean** and the **harmonic mean** of move accuracies, and average those two numbers. Never label the final move of a game an inaccuracy, mistake, or blunder.

### Move Classification Thresholds

Chess.com does not publish its exact internal accuracy formula, so the Chess.com column below reflects community-documented expected-score bands, while the Lichess column reflects cutoffs cited in academic benchmarking of Lichess's published metric.

| Label | Lichess Cutoff (Δ Win%) | Community Chess.com Band | Recommended Hanbit Default Rule |
| --- | --- | --- | --- |
| **Brilliant (`!!`)** | Not native | Sound sacrifice (unpublished) | Engine #1, depth 16+, non-pawn sacrifice, starting eval −0.50 to +2.00, stays ≥ −0.50, ≥ 2 material points still sacrificed after 2 replies |
| **Great (`!`)** | Not native | Only strong move | Engine #1 where #2 option drops ≥ 12 Win% points |
| **Best (`★`)** | `0` (top engine move) | `0` | Exact or tied #1 engine score |
| **Excellent / Good** | `< 10` | `0–2` / `2–5` | `≤ 2` (Excellent), `2 < Δ ≤ 5` (Good) |
| **Inaccuracy (`?!`)** | `≥ 10` | `5–10` | `5 < Δ ≤ 10` (with optional strict Lichess `≥ 10` toggle) |
| **Mistake (`?`)** | `≥ 20` | `10–20` | `10 < Δ ≤ 20` |
| **Blunder (`??`)** | `≥ 30` | `> 20` | `Δ > 20`, or allowing a new forced mate |

### Engine Performance & Plain-Language Coach Explanations

Keep the existing 250 ms UI evaluation throttle (covered by `src/engine/throttle.test.ts`) so board interactions remain fluid. Resolve evaluations through a fast three-tier cascade: instant Polyglot `.bin` lookup for Book moves, optional cached `lichess_db_eval` entries for deep opening positions, and the local Stockfish worker for novel positions.

To fix the "generic content text" limitation flagged in `docs/APP-REPORT.md`, add a deterministic **Position Evidence Analyzer** (`src/chess/coachExplain.ts`) that inspects board changes before generating each coach note: new forks, absolute pins, skewers, threats, undefended destination squares, captures, and material balance (`1/3/3/5/9`). Pair it with an optional **Mistake Preventer** mode in `/analysis` and sparring that highlights only candidate moves rated Mistake or Blunder with orange/red target rings *before* you commit, explaining the trap on tap.

---

## 7. Gamification Without Dark Patterns: Habits, Proof and Delight

Duolingo demonstrates how bite-sized steps, friendly microcopy, visible progress, and streaks sustain daily practice—a vendor gamification blog (StriveCloud) reports a 14% day-14 retention boost among users offered a streak wager. At the same time, UX commentary and player critiques highlight how over-indexing on XP farming and fear of breaking streaks can undermine genuine learning. Because this app is strictly for your growth, tie every reward to real chess improvement.

Unify motivation across four mechanics:

| Mechanic | Source Inspiration | How It Works in Hanbit Chess |
| --- | --- | --- |
| **6 Opening Modes** | Chessreps | Every opening pack supports **Learn**, **Practice** (FSRS), **Drill** (mistake-free streak), **Time** (60-second clock with time bonuses), **Puzzles** (opening-tagged middlegame tactics), and **Arena** (live play against rating-bucketed replies) |
| **Expressive Medals** | Take Take Take | Post-game badges rewarding *how* you play: `Brilliant Move`, `Comeback` (won after dropping low in Win%), `Never Resign` (saved a tough position), `Clean Opening`, and `Trap Catcher` |
| **Proof, Not Streaks** | King Takes King | Each training goal shows two progress bars—**Drill Mastery** and **Real-Game Proof** (verified across your next imported or bot games before marking the step complete) |
| **Humane Streaks** | Ethical Duolingo pattern | Built-in Rest Day / Freeze shields and encouraging microcopy with zero punitive guilt popups |

---

## 8. OpenCode Agent Operating Contract (`AGENTS.md` Specification)

OpenCode automatically loads `AGENTS.md` from the repository root and combines nested files closer to the edited workspace. Keep the root `AGENTS.md` concise—under 150 lines, command-first, free of secrets/API keys—and link out to this blueprint for deeper context.

### Ready-to-Copy Root `AGENTS.md` Template

```md
# Hanbit Chess — Agent Instructions (OpenCode)

Offline-first personal chess coach web/PWA + Capacitor Android app (React 19, React Router 7, Tailwind CSS 4, `chess.js`, `@lichess-org/chessground`, Zustand, Dexie/IndexedDB, local Stockfish).

## Commands (run from repo root)
- Install: `npm install`
- Dev server: `npm run dev`
- Typecheck: `npx tsc -b --noEmit`
- Unit tests: `npm test` (single file: `npx vitest run src/board/arrowPath.test.ts`)
- Content integrity check: `node scripts/content-report.mjs`
- Production build: `npm run build`
- Android debug APK: `bash scripts/make-apk.sh`

## Progressive Disclosure Docs
- Master Blueprint (IA, Design, Openings, FSRS, Review): `docs/DREAM-COACH-BLUEPRINT.md`
- Baseline Audit & Known Issues: `docs/APP-REPORT.md`

## Hard Boundaries & Architecture Rules
- Routes live in `src/ui/routes.ts`; keep 5 primary bottom tabs (Today, Study, Play, Review, Me) with all tools reachable in <=2 taps.
- Board UI lives in `src/board/`; game logic & coach explainers in `src/chess/`; persistence in `src/db/`; settings in `src/settings.ts`.
- Never commit API tokens, Lichess OAuth keys, or secrets.
- Preserve the 250 ms Stockfish UI evaluation throttle (tested in `src/engine/throttle.test.ts`).
- Preserve `white-space: normal` + `max-width: 100%` wrapping on `.btn` inside `LessonLayout` so 320px/360px viewports never overflow.
- Never minify large JSON packs into single-line diffs; emit deterministic pretty-printed JSON.
- Do not scrape proprietary sites (e.g., ochess.app); build deep lines from open datasets (`lichess-org/chess-openings`, Lichess Elite/Open PGNs, `lichess_db_eval`, `lichess_db_puzzle`, Polyglot `.bin`).
- Always persist FSRS `revlog` entries in Dexie from day one (using `ts-fsrs`).

## Definition of Done (every task)
1. `npx tsc -b --noEmit` passes with 0 errors.
2. `npm test` passes (include Vitest tests for new math/parsers: Zobrist, Win%, FSRS mapping).
3. If data/packs/lessons/traps changed: `node scripts/content-report.mjs` reports 0 errors.
4. `npm run build` succeeds.
5. UI changes verified at 320px and 360x640 mobile viewports with zero horizontal overflow.
```

### Phased Execution Roadmap for Iceman

Execute one phase per session to keep diffs small, testable, and green at every milestone:

| Phase | Scope | Concrete Acceptance Criteria |
| --- | --- | --- |
| **Phase 0: Stabilize & Reconcile** | Fix `.btn` wrapping in `src/styles.css`, harden `OpeningLesson`/`TrapLesson`/opening details at 320px & 360px, reconcile 3 extra packs outside `opening-catalog.json`, commit `AGENTS.md` | 0 horizontal overflow on 320x640 & 360x640; all 55 opening packs accounted for; `content-report.mjs` = 0 errors |
| **Phase 1: IA & Design System** | Refactor 5-tab hubs (`Today`, `Study`, `Play`, `Review`, `Me`) with pinned segmented sub-navs; bundle `Plus Jakarta Sans` + `JetBrains Mono` (`tabular-nums`); group `/openings` by ECO A–E + rating filter chips | Every route in `src/ui/routes.ts` reachable in ≤ 2 taps without scrolling `/profile`; eval/clocks use `tabular-nums` |
| **Phase 2: Deep Openings & Polyglot** | Build `src/chess/polyglot.ts` (Zobrist + adjacent en passant check + binary search); write `scripts/build-deep-openings.mjs`; deepen shallow packs (`french-defense`, `royal-english`, `sicilian-defense`, etc.) to 10–16+ moves with middlegame puzzles | Unit test verifies `e2e4` = `0x031C` and transposition hash equivalence; 0 shallow 2-node core packs remain; `content-report.mjs` = 0 errors |
| **Phase 3: FSRS & Closed Loop** | Install `ts-fsrs`; add `fsrsCards` + `fsrsRevlogs` Dexie tables; unify review queue across openings, traps, endgames, and mistake retries; build the 6 Chessreps-style modes | Auto-grading (`wrong`/`hint`/`clean`/`fast`) persists cards & revlogs offline; Today hub shows live due count |
| **Phase 4: Game Review & Coach** | Implement Lichess `Win%`/`Accuracy%` + volatility/harmonic aggregation in `src/chess/accuracy.ts`; add `coachExplain.ts` board-evidence notes; add Mistake Preventer toggle & post-game auto-leak creation | Unit test verifies `cp 100 -> -50` yields Δ = 13.7 and `53.7%` move accuracy; blunders auto-seed `/puzzles/mistakes` |
| **Phase 5: Story, Medals & APK Polish** | Add 16-legend style matching, "Proof, Not Streaks" real-game verification, Take Take Take style medals, humane streak shields, and Android APK verification | `scripts/make-apk.sh` builds clean debug APK; touch-drag drawing, reduced-motion, and offline mode verified |

When handing this off to Iceman in OpenCode, kick off with one focused prompt: *"Read `AGENTS.md` and `docs/DREAM-COACH-BLUEPRINT.md`. Execute Phase 0 only, verify every item in Definition of Done, and report back with test output and 320px/360px viewport verification before starting Phase 1."*
