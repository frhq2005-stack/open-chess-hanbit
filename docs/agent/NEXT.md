Ticket: AUTOPILOT-7 (LOOK)
Step: 1 (token/variable pass)
Branch: web/best
Last green: 41aee59 (typecheck pass, arrowPath+throttle tests pass, APK built: /sdcard/Download/hanbit-test-41aee59.apk)
Resume by: Read docs/agent/AUTOPILOT.md and docs/agent/PROGRESS.md. Continue AUTOPILOT-7.
Waiting for owner: none

What is done (autopilot 1-6):
- 1 SPEED: useAnalysis 120ms->250ms, deferred startSync/requestPersistentStorage (182d904)
- 2 LESSON SCREEN: LessonLayout 100dvh, no-scroll 360x640 for openings/traps (a6abac7)
- 3 ENDGAMES: /endgames/:id uses LessonLayout + Learn/Practice (1549d31)
- 4 KNIGHT ARROWS: already implemented+tested (8498b66)
- 5 DRAW TOOL: undo added, draw mode fixed, shared Board (20dae46)
- 6 SPOTLIGHT: dim non-lit squares in learn mode, tap to dismiss (41aee59)

Next (AUTOPILOT-7 LOOK, MASTER section 6):
- Apply CSS variables: light bg #FFFCF5, ink #23262F, sun #FFC93C, primary #3F6FF0, alert #FF5A36; dark bg #191C33, surface #262A48, ink #FFFCF5.
- Cards/main buttons: 2.5px solid border, hard shadow 4px 4px 0, press moves into shadow.
- Do one screen per commit: Home, lesson, openings, puzzles, the rest.
- Then AUTOPILOT-8 NAVIGATION (5 tabs Today/Learn/Play/Review/Me, no More page), AUTOPILOT-9 CORRECT LESSONS, AUTOPILOT-10 DEPTH.
