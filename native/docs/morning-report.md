# Morning report - the native UI run

## 1. Headline
The native app now wears Hanbit and behaves like an app: the full UI read-through (9 screens,
6 components, 8 services), the Hanbit design tokens, back navigation, an off-thread engine,
an animated board with user marks, and a tested one-way importer for your old data.

## 2. Parity matrix snapshot
`parity-checklist.md`: everything in the native tree was read in full and the status corrected from what the code does.
Still unported: opening hub/explorer/trainer, traps screen, endgame catalogue, curriculum, goals, profile,
rush/daily/mistakes puzzles, backup export, sync, the coach, variant engines in the UI, i18n strings.

## 3. Numbers
- Kotlin compiles (the whole app) after every change; the final APK is built locally.
- Unit tests: the backup parser's 6 JVM tests pass (the native module had no test setup before).
- Touch targets: the kit's 44 dp rule now applies (the chip and buttons come from the theme).
- Raw font sizes and radii: replaced with theme roles across every screen and component read.

## 4. Overnight decisions (rejected alternative in brackets)
- Docs in `native/docs` [the root docs of the old repo: it stays untouched].
- The package is `app.hanbit.chess(.debug)`: the brief's `app.hanbit.app` does not match the code.
- UI in `androidMain` for now [forcing expect/actual for a single platform].
- The importer keeps every row verbatim [mapping only known fields: would silently drop data].
- Board marks by long press [a toolbar over the board: it covers a square].

## 5. Prepared, unexecuted
- Install `Hanbit-Native-debug.apk` on the phone and walk it (no adb from this environment).
- Cutover (yours): export from the old app, import here, confirm, uninstall the old one.

## 6. Known debt, ranked
1. English-only strings (the i18n mechanism exists: `AssetRepository.i18nString`).
2. The opening/trap/endgame/curriculum screens are not in the native app yet.
3. No sync outbox worker; no backup export.
4. Reckless is 65 MB unstripped; the debug build is not R8-minified.

## 7. What to test on the phone
Install the APK, then: the violet theme, a game against a bot, back from sub-screens, drawing an arrow by long press, the sliding piece, importing a backup JSON from the Import screen.

## 8. Next move
Port the openings catalogue + trainer onto the existing SM-2 and opening crates, then the review screen's golden classifications.
