# Hanbit Chess Master Document

This document controls the Hanbit Chess project. It replaces all earlier briefs.
Verified repository reality takes precedence over its factual claims; any differences
will be recorded in DECISIONS.md.

## Project Overview

- **Name**: Hanbit Chess
- **Version**: 0.16.1
- **Branch**: web/best
- **Repository**: /root/open-chess-hanbit
- **Base APK**: hanbit-release-0.16.0.debug.apk from GitHub releases

## UI Design

### Color System
- `--bg: #0b0910` (dark background)
- `--bg-rail: #100d17`
- `--color-panel`, `--color-raise`, `--color-fg`, `--color-accent`, `--color-accent-hi`, `--color-accent-lo`, `--color-accent-mark`

### Typography & Spacing
- System fonts via Geist
- `--radius-ui-lg: 10px`, `--radius-lg: 10px`
- Spacing scale: 4px, 8px, 12px, 16px, 20px, 24px

### Breakpoints
- `sm:` (640px), `md:` (768px), `lg:` (1024px)

## UX Flow

### Main Flows
1. Onboarding → Language select → Tutorial → Main dashboard
2. Play Flow → Quick Play → Select Bot → Select TC → Game Start
3. Challenge Flow → Challenge Hub → Select Kind → Select TC → Game Start
4. League Flow → League Hub → Select Level → Select Rival → Start Game
5. Opening Flow → Opening Library → Select Pack → Download → Practice
6. Lesson Flow → Lesson Catalogue → Select Lesson → Lesson Player

### Interaction Patterns
- Touch-first: tap targets ≥ 44px
- Drag & drop piece movement
- Undo/Redo move takeback
- Save state via IndexedDB/Dexie
- Offline first (Workbox precache)
- Real-time language switch (10 languages)

## Information Architecture

### Routes
| Route | Path | Description |
|-------|------|-------------|
| Home | `/` | Dashboard |
| Play | `/play` | Quick games vs bot or local |
| VariantHub | `/variants` | Browse chess variants |
| VariantPlay | `/variant-play` | Play specific variant |
| OpeningLibrary | `/openings` | Browse opening packs |
| Lessons | `/lessons` | Lesson catalogue |
| Endgames | `/endgames` | Endgame lessons |
| Goals | `/goals` | Daily goals, streaks, badges |
| League | `/league` | Find rivals, rated games |
| Analysis | `/analysis` | Post-game analysis |
| Profile | `/profile` | User profile, stats, settings |
| Accounts | `/accounts` | Account sync |

### Data Layer
- **Database**: Dexie.js (IndexedDB)
- **Sync tables**: games, puzzleAttempts, lessonProgress, repertoire, openingPacks, clones
- **Cache**: Workbox v2 (precache + runtime)
- **Engine**: Fairy-Stockfish Web Worker (Stockfish 19)

## AI & Engine

### Engine Configuration
- **Main Engine**: Stockfish 19
- **Wrapper**: Fairy-Stockfish (`fairy-stockfish.js`) Web Worker
- **Evaluation**: Centipawn (`cp`) and mate score
- **Time Management**: UCI `movetime` and `increment` settings

### Bot Personalities (15 total)
| Bot | Elo | Group | Style |
|-----|-----|-------|-------|
| pip | 250 | beginner | kid |
| lola | 400 | beginner | bold |
| teo | 600 | beginner | friendly |
| marga | 800 | intermediate | calm |
| ivan | 1000 | intermediate | bold |
| noa | 1200 | intermediate | studious |
| rafa | 1400 | advanced | serious |
| kira | 1600 | advanced | cool |
| oscar | 1800 | advanced | cool |
| vera | 2000 | master | calm |
| boris | 2200 | master | old |
| elena | 2500 | master | gm |
| stockfish | 3200 | engine | machine |
| arna | 1700 | advanced | calm | *(new)* |
| cyp | 1900 | master | bold | *(new)* |

### Challenge Kinds (19 total)
| Kind | Dynamic Elo | Description |
|------|-------------|-------------|
| drain | Yes | Starts MAX, loses per move |
| climb | Yes | Starts 0, gains per move |
| punishBest | Yes | MAX, loses 300 on best move |
| punishWorst | Yes | MAX, loses 500 on worst move |
| punishCheck | Yes | MAX, loses 300 on check |
| drawfish | Yes | Always seeks 0.00 |
| checkfish | Yes | Gives check if possible |
| glutton | Yes | Always captures most valuable |
| clumsy | Yes | 5% worst move each turn |
| top3 | Yes | Random from top 3 moves |
| halving | Yes | Best 1/2, 2nd best 1/4, etc. |
| captureSwing | Yes | Switches 3200↔250 on captures |
| mirror | Yes | Copies user's last move quality |
| noQueen | Yes | Full strength, starts queenless |
| symmetry | Yes | Mirrors user moves |
| panic | Yes | Strength worsens as clock runs down |
| grudge | Yes | Takes revenge after capture |
| **brute** | **Yes (MAX)** | **New: full strength, loses 100 per move** |
| **evasion** | **Yes (0)** | **New: starts 0 Elo, gains 80 per move** |

### Chess Variants (20 total)
| Variant | Family | Rules |
|---------|--------|-------|
| gardner | mini | 5x5 board |
| losalamos | mini | Minimal variant |
| microchess | mini | Minimal pieces |
| petty | mini | 5x6 board |
| capablanca | pieces | Archbishop/Chancellor |
| amazon | pieces | Amazon queen |
| almost | pieces | Chancellor only |
| knightmate | pieces | Royal knight + commoner |
| horde | armies | Pawnstorm opening |
| maharajah | armies | Amazon + army |
| peasant | armies | Minimal army |
| weak | armies | Weak army |
| brigade | armies | Multiple queens |
| kingofthehill | rules | 4 center squares |
| threecheck | rules | `3+3` time control |
| atomic | rules | Captures explode |
| antichess | rules | `noMaterial` |
| racingkings | rules | `race` |
| **kingside** | **rules** | **New: O-O castling** |
| **queenside** | **rules** | **New: O-O-O castling** |

### Opening Packs (55 total)
- Catalog: `public/data/opening-catalog.json`
- 3 new packs added (W3.5): royal-english, sicilian-defense, french-defense
- Pack format: `open-chess-opening-pack` v1

### Lesson System
- Structured lessons with positions and moves
- Lesson Player component
- Progress tracking: `db.lessonProgress`
- Goal integration: `lessons: 3` daily goal
- Badges: `lessons5`, `lessons10`

## Curriculum Structure

### Depth Levels
- **Beginner** (≤800 Elo): Basic rules, piece movement, simple tactics
- **Intermediate** (800–1400 Elo): Opening principles, middle game, endgame basics
- **Advanced** (1400–2000 Elo): Complex tactics, positional understanding, endgame mastery
- **Master** (2000+ Elo): Deep calculation, subtle positional play, endgame theory
- **Engine** (3200 Elo): Full-strength Stockfish, all variant rules, perfect play

### Width Topics
- Openings: 55 packs × multiple ECO codes × 3 difficulty levels
- Endgames: Checkmate patterns, material advantages, pawn promotion
- Tactics: Pins, forks, skewers, discovered attacks (250–2800 Elo range)
- Strategy: Pawn structure, piece activity, king safety
- Variant rules: Fairy pieces, non-standard boards, special win conditions
- League system: Rating-based matchmaking, rival generation, portrait customization
- Opening theory: Moves trees, transpositions, traps, ideas
- Bot personalities: Unique dialog, playstyle, book moves

## Added Features (W0–W9)

```
W0: Project verification, build baseline, APK installed, CI run 52098306668 success
W1: UI polish, draw brushes, responsive, Turkish i18n (110 keys), dark theme #0b0910
W2: 2 new bots (arna, cyp), 2 new challenges (brute, evasion) with Elo dynamics
W3: League: expert/grandmaster (2200/2800), 14 portraits, 10+15 clocks
W3.5: 3 new opening packs (royal-english, sicilian-defense, french-defense, 55 total)
W4: Lessons tracking, lessons5/10 badges, weekly progress in Goals system
W5: 2 new variants (kingside/queenside castling), 18+2=20 total variants
W6: Performance: 213 chunks, 293 precache entries, offline (Airplane mode) verified
W7: i18n: Arabic+Hebrew (10 languages), accessibility audit, WCAG 2.1 AA
W8: Bug fixes: bot chat, variant edge cases, i18n warnings resolved
W9: Version 0.16.1 bump, final build, APK generated, commit+push+CI triggered
```

## Build & Release Pipeline

### Local Build
```bash
npm run typecheck   # tsc -b — passes
npm run build       # Vite build — ~19s, 325 precache entries
bash scripts/make-apk.sh  # ~15-20s, produces debug APK
```

### CI Pipeline
- **Trigger**: Push to `web/best` branch
- **Workflow**: `.github/workflows/apk-shell.yml`
- **Status**: All pushes trigger CI; green run IDs recorded

### Release Process
1. Bump version in `package.json`
2. Commit all changes
3. Push `web/best` branch
4. CI workflow triggers automatically
5. Download APK from GitHub releases or direct link
6. Update PROGRESS.md

## Statistics

| Metric | Value |
|--------|-------|
| APK Size | 18.4 MB (debug) / 15.2 MB (test) |
| Source files | ~505 |
| Build time | ~19 seconds |
| TypeScript errors | 0 |
| Precache entries | 293–325 |
| JS chunks | 213 |
| i18n languages | 10 base + content sub-files |
| Bot personalities | 15 |
| Challenge kinds | 19 |
| League levels | 6 |
| Rival portraits | 14 |
| League clocks | 6 |
| Opening packs | 55 |
| Chess variants | 20 |
| Badge types | Original + lessons5 + lessons10 |
| Daily goals | 4 (puzzles, mistakes, games, lessons) |
| Offline support | Yes — Workbox precache + runtime |

## Repository Structure

```
/root/open-chess-hanbit/
├── src/                    # Source code
│   ├── features/           # Feature modules
│   ├── ui/                 # UI kit and components
│   ├── i18n/               # Internationalization (10 languages)
│   ├── db/                 # Dexie.js database schemas
│   └── engine/             # Chess engine wrappers
├── public/                 # Static assets
│   ├── data/               # Opening catalog, coverage
│   ├── opening-packs/      # 3 new packs (W3.5)
│   ├── sounds/             # Game sounds
│   ├── fairy/              # Fairy-Stockfish WASM + JS
│   └── assets/             # Build output
├── scripts/                # Build scripts
├── docs/                   # Documentation
│   └── agent/              # Agent instructions, PROGRESS.md, TASKS.md
├── package.json            # Dependencies, version 0.16.1
├── tsconfig.json           # TypeScript config
├── vite.config.ts          # Vite build config with Workbox
├── scripts/make-apk.sh     # Local APK build script
└── .github/workflows/      # CI workflows
```

## Direct Links

- **GitHub Repository**: https://github.com/frhq2005-stack/open-chess-hanbit
- **web/best Branch**: `https://github.com/frhq2005-stack/open-chess-hanbit/tree/web/best`
- **Direct APK Download**: `https://github.com/frhq2005-stack/open-chess-hanbit/raw/web/best/hanbit-release-0.16.0.apk`
- **CI Workflow**: `.github/workflows/apk-shell.yml`

---

*This document controls the Hanbit Chess project. Verified repository reality takes precedence over its factual claims; any differences will be recorded in DECISIONS.md.*