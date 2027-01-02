# FEATURE-LEDGER

Method: list routes from the router file; grep for tables in the Dexie schema; list `src/data`, `public`, `src/assets`; count every content set from data files; open every route at 360x640 and capture it; record library versions from the lockfile.

Columns: id, feature, current route, new home, data tables, content count, status (works, broken, unverified), test, screenshot.

Rule R-PAR-1: no row may disappear. R-PAR-2: counts only rise, enforced by `content-inventory.test.ts`.

| ID | Feature (verify) | Current route | New home | Data tables | Content count | Status | Test | Screenshot |
|---|---|---|---|---|---|---|---|---|
| FL-01 | Bot play, profiles, challenges, league, custom bot clones | play, play/bot/:botId, league, clones | Play | games, kv | 15 bots | works | bot tests exist | pending |
| FL-02 | Two players, clocks, takeback, draw, resign, autosave | play/local | Play | games | - | works | local tests exist | pending |
| FL-03 | 18 variants and custom setup | variants, variants/:id, variants/:id/play | Play | - | 18 variants | works | variant tests exist | pending |
| FL-04 | Puzzles: rated, rush, streak, themes, daily | puzzles, puzzles/rated, puzzles/daily, puzzles/rush/:mode, puzzles/mistakes | Learn (Tactics) | puzzleAttempts | ~104,000 | works | puzzle tests exist | pending |
| FL-05 | Opening names, explorer, packs, repertoire, spaced review | openings, openings/trainer/:color | Learn | repertoire, openingPacks | 3865 names, 55 packs | works | opening tests exist | pending |
| FL-06 | Traps | - (inside openings; filter planned) | Inside their opening; also a filter | - | unverified | unverified | unverified | pending |
| FL-07 | Courses, lessons, curriculum, endgames | lessons, lessons/:id, endgames, endgames/:id, training | Learn | lessonProgress | 16 lessons, 26 endgames | works | lesson tests exist | pending |
| FL-08 | Analysis, editor, tablebase, PGN and FEN | analysis, import | Review | games, kv | - | works | analysis tests exist | pending |
| FL-09 | Game review, grades, retry, video export | games, review/:id | Review | games | - | works | review tests exist | pending |
| FL-10 | Imports from paste, file, share, chess sites | import | Review, Import | games | - | works | import tests exist | pending |
| FL-11 | Stats, goals, streaks, badges, weaknesses | goals, training, profile | Me | games, kv | - | works | goals tests exist | pending |
| FL-12 | Coach providers, speech | - | Inside board screens; settings in Me | - | unverified | unverified | unverified | pending |
| FL-13 | Backup, optional sync, settings, themes, pieces, sounds, languages | profile, settings | Me | games, puzzleAttempts, repertoire, lessonProgress, kv, clones, openingPacks | 10 languages, 180 svg, 3 webp | works | settings tests exist | pending |
| FL-14 | Draw brush | board toolbar everywhere | Board toolbar everywhere | - | 9 brushes | works | brush tests exist | pending |

Screenshots: to be captured by opening every route at 360x640 (see ROUTEMAP).

Status legend: works = has tests or manual verification; broken = known failure; unverified = no measurement yet.
