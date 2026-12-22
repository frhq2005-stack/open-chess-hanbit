# Native ← web parity checklist

What the native app (`native/android`) still lacks against the web app, and how each item would
be implemented. Status is from the native file inventory: `Home, Play, Puzzles, Review, Analysis,
Settings` screens, the `EcosystemScreens` group, components `BoardCanvas, EvalBar, EvalGraph,
MoveList, PlayerBar, QualityBadge`, and the core `AssetRepository, EngineService, GameDatabase,
HanbitNative, Models, PieceCache, SoundManager, AppState`. Items marked *verify* may already be
inside `EcosystemScreens.kt` and need a read before being built.

## 1. Navigation and shell

| Item | Status | How it would be implemented |
|---|---|---|
| Grouped navigation (Play / Learn / Progress / Settings) | partial | `HanbitApp.kt`: a `NavigationBar` for the four hubs plus `NavigationSuiteScaffold`-style rail on wide screens, a `NavHost` per group; the groups as sealed classes with route ids |
| One place per page (no duplicate hubs) | missing | delete any duplicate entry when a route becomes reachable from a hub; the web's rule |
| Engine badge on every engine surface | missing | a `EngineBadge` composable reading `AppState.engine`; shown in the board header |
| Deep links / process-death restore | missing | `SavedStateHandle` in the NavHost plus the `AppState` snapshot written to the store |

## 2. Play

| Item | Status | How it would be implemented |
|---|---|---|
| Bot game with the engine | present | `EngineService` + the FFI UCI host; 10 bot personas, clocks, promotion, game-over dialog with review/rematch, sounds and haptics (PlayScreen, read in full) |
| Bot selection UI (13+ bots, groups, avatars) | partial (*verify*) | `BotPicker` composable fed by the `Models.Bot` list from assets; avatars from `PieceCache`/svg assets |
| Two-player mode | present | PlayScreen's 2-Player toggle; the engine is skipped for it |
| Clocks (base + increment, flag detection) | *verify* | a `ClockViewModel` with `System.currentTimeMillis` ticks, `LaunchedEffect` per side; the Rust side already has the pure rules for golden tests |
| Sounds (wood/piano/nes/futuristic/sfx) | partial | `SoundManager` exists; needs the four pack assets wired to `SoundPool` and the move/correct/wrong/end events |
| Haptics | missing | `HapticFeedback` from `LocalView.current.performHapticFeedback(...)` on move, correct, game end |
| Premoves | missing | queue a move while the engine thinks; apply after its reply (the web's `premoves.ts` logic ported to `hanbit-core` with goldens) |
| Arrow drawing / square highlighting | missing | `AnnotatedBoard` equivalent: pointer-input drag → `drawingState`, rendered as Canvas overlays in `BoardCanvas`; the web's `AnnotatedBoard` is the spec |
| Promotion picker | missing | a `Popup`/`DropdownMenu` on the promotion square with the four pieces |
| End-of-game dialog + rematch | *verify* | `AlertDialog` with result, accuracy, Review / Rematch / New |
| League and Variants entry | missing | routes to the existing hub screens; Variants needs the Fairy engine in `EngineService` |

## 3. Openings (Learn)

| Item | Status | How it would be implemented |
|---|---|---|
| Catalogue browse (families, search, levels) | partial | `OpeningsScreen` lists the packs and searches the opening book by name/ECO; no family grouping, level picker or filters yet. Needs the grouped list of the web library | `EcosystemScreens`: a `LazyColumn` of family cards from the catalog JSON (the same grouping as the web) |
| Opening hub (line tree, repertoire status, related traps/lessons) | missing | confirmed: no hub screen exists | a hub screen keyed by opening id: tree as a `LazyColumn` of plies, side pre-filled, links to the sub-features; this is the `docs/ecosystem-matrix.md` hub node |
| Explorer (live tree, W/D/L, branch, side switch) | missing | confirmed: only a static search list | the Rust `openings` crate loads `openings.json` once into an EPD map; the UI asks it for continuations; the stats table is a LazyColumn with proportional bars |
| Trainer (SM-2 sessions, flipped board, scripted replies) | missing | confirmed: no trainer screen | the Rust `repertoire` crate (SM-2 is already ported with goldens); a `TrainerView` with the board orientation forced to the card's side |
| Add to repertoire with the correct side | missing | write to the `repertoire` table through `store`; the side is the pack colour, not the board's turn |
| Opening lesson / practice (guided + recall) | missing | the `lessons` crate drives the step state; the composable mirrors the web `CourseSession` |
| Traps catalogue + trap lessons | missing | confirmed: no traps screen (the web's Traps tab in Openings has no native counterpart) | `EcosystemScreens` may list traps; the lesson is the lesson engine over a trap course |
| Endgame catalogue + player + puzzles | missing | confirmed: `LearnScreen` says "Learn & Endgames" but only lists the generic lessons | endgame data is in assets; the player is the lesson engine with a board

## 4. Puzzles

| Item | Status | How it would be implemented |
|---|---|---|
| Rated solver with rating updates | *verify* | `PuzzlesScreen` + the 104k puzzle buckets in assets; the Glicko logic goes in `hanbit-core` with TS goldens |
| Rush modes (3/5/10, streak) | missing | a timer + the same solver; a `RushViewModel` with a countdown and a score
| Daily puzzle | missing | pick by date from the buckets (the web's rule ported to Rust)
| Mistakes + memory schedule | missing | the attempts table in `store`, the interval schedule ported to Rust with goldens
| Theme browsing | missing | the theme groups from the puzzle index, a filterable list

## 5. Review

| Item | Status | How it would be implemented |
|---|---|---|
| Full pipeline with byte-identical classifications | partial | `EngineService` + the Rust review; the TS classifier is the golden source - dump fixtures from it and assert in Rust |
| Two-pass + transposition cache + rayon | missing | the `review` crate: first a shallow sweep, then deepen only uncertain positions; `rayon` over positions with the engine serialized per worker
| Summary (accuracy, curve, key moments, WDL) | *verify* | `EvalGraph` + a summary column
| Step into a variation and resume | missing | the board's explore mode: a move creates a variation overlay, the engine evaluates it, a Resume button returns to the review ply
| Review from the analysis board | missing | a Review button that saves the line through `store` and opens `/review/<id>`

## 6. Analysis

| Item | Status | How it would be implemented |
|---|---|---|
| Eval bar, MultiPV, engine toggle | present | AnalysisScreen: engine-mode switcher (Auto/Stockfish/Reckless/Dual/Fairy), MultiPV streaming, dual-consensus panel, opening lookup (read in full) |
| Threats overlay, hint arrows | missing | the `hangingThreats` equivalent in `hanbit-core`, arrows in `BoardCanvas`
| Board editor | missing | a piece palette + drag on `BoardCanvas`, then a FEN to the game state
| Game review hand-off | missing | as in Review

## 7. Games, import, data

| Item | Status | How it would be implemented |
|---|---|---|
| Games list with filters and export | partial | `GamesHistoryScreen` lists saved games and opens a review; no filters or PGN export | `GameDatabase` + a LazyColumn with the filter chips, a PGN share intent
| Import: chess.com archives, Lichess, PGN paste/file | partial | `ImportScreen` parses a pasted PGN, saves and opens it; no archive/Lichess import, no file picker | the Rust HTTP client (or the existing JS-style client in Kotlin) + `store` writes; the web's `sources.ts` is the spec
| Accounts panel (usernames, ratings, auto-sync) | missing | kv `linked-accounts` in the store; the public API clients; the same six-hour guard
| Backup export / import | missing | `exportAll` in the store (JSON envelope, the same shape as the web) + a file picker
| Supabase sync | missing (optional) | the `sync` crate; off unless configured

## 8. Profile, goals, training

| Item | Status | How it would be implemented |
|---|---|---|
| Profile stats (results, by opening, vs bots) | missing | `WeaknessesScreen` shows league/puzzle/sprint ratings and weak-spot counts; no profile page | aggregate queries over the games table
| Goals (daily, streak, badges) | missing | confirmed: no goals screen | the `goalProgress` logic in Rust with TS goldens
| Training / weak spots + lesson recommendations | partial | weak spots by phase are listed; no plan, drills or lesson recommendations | the `buildProfile` logic in Rust (the review explanations are already there) + the recommend table
| Clones / League | missing | both exist in the web; the native needs the UI + the clone book storage
| Coach (AI commentary) | missing | a Rust HTTP client (OpenAI-compatible) behind `hanbit-ffi`; the panel shows the comment and `TextToSpeech` speaks it; a key stored in EncryptedSharedPreferences, never in the DB

## 9. Learn path, lessons, curriculum

| Item | Status | How it would be implemented |
|---|---|---|
| Learn path (tracks, levels, progress) | missing | confirmed: no curriculum screen | the `curriculum` builder in Rust over the catalog + traps + endgames; progress in kv
| Lessons hub + lesson player | present | `LearnScreen`: list with completion, a step player (puzzle steps, hint, correct/wrong sounds, progress) | the `lessons` crate + the step composables
| Endgame lessons | *verify* | the endgame data is in assets

## 10. Settings

| Item | Status | How it would be implemented |
|---|---|---|
| Board themes, piece sets, sound packs | partial | `SettingsScreen` exists; the pickers read the assets and write `AppState` |
| Languages (8) | partial | strings are in `assets/i18n`; a locale picker + `Resources` update
| Engine defaults (kind, threads), practice prefs | missing | the settings model in `store` kv, read by the engine and the lesson sessions
| Data export/import, About with build stamp | missing | as in section 7; the build stamp from `BuildConfig`

## 11. Cross-cutting quality

| Item | Status | How it would be implemented |
|---|---|---|
| Motion system (150-250 ms, transform/opacity) | missing | `AnimatedContent`/`animateContentSize` with one easing family in the theme; `LocalMotionDuration`
| Touch targets ≥44 dp | partial | enforce in a native `HanbitButton`/`HanbitRow` kit (the web's kit rule)
| Typography roles | missing | a `Typography` with the DESIGN.md scale (xs…display), one per role
| Component kit (cards, rows, chips, headers, empty states, banners) | missing | `ui/kit` package, mirroring `src/ui/kit`
| Reduced motion | missing | read `Settings.Global.ANIMATOR_DURATION_SCALE` and skip animations
| i18n key parity check | missing | a Gradle task comparing the 8 language JSONs (the web's test as a build check)
| Error boundaries / offline states | missing | a `Compose` error boundary equivalent (a `rememberSaveable` state + a fallback composable) and offline banners

## Read-through findings (all files read in full)
- **i18n**: the mechanism exists (`AssetRepository.i18nString`, 8 language JSONs in assets) but the screens pass hardcoded English. The work is mechanical: replace each literal with an i18n key.
- **Engine threading (fixed)**: `EngineService.analyzeStream` ran the blocking UCI read loop on the collector's thread - the UI thread in every screen. It now uses `flowOn(Dispatchers.IO)`.
- **Design tokens (fixed)**: the theme was the old green Open Chess palette; it is now the Hanbit violet set with a light theme, three radii, type roles instead of raw sizes, and white on the accent.
- **Back navigation (fixed)**: `HanbitApp` had none; Android back now closes the sheet and returns from sub-screens.
- **Board (fixed)**: selection/last-move used the old green; now Hanbit violet. Still missing: user-drawn arrows and piece-move animation.
- **Shared chip**: duplicated in Settings and Puzzles; now one `HanbitChip`.
- **Storage**: `GameDatabase` (SQLite WAL) has games, progress, ratings, weaknesses and a sync outbox, but no importer for the old app's JSON backup.
