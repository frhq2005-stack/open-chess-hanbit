# Screen Inventory

| ID | Screen | Routes | Files | States | Status |
|---|---|---|---|---|---|
| home | Home / Today | / | src/features/home/Home.tsx | default, loading, due, empty | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| play-hub | Play hub | /play | src/features/play/PlayHub.tsx | default | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| play-bot | Play vs bot | /play/bot/:botId | src/features/play/PlayBot.tsx | setup, playing, game-over | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| play-local | Play local | /play/local | src/features/play/PlayLocal.tsx | setup, playing | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| league | League | /league | src/features/league/LeagueScreen.tsx | default | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| variants-hub | Variants hub | /variants | src/features/variants/VariantsHub.tsx | default | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| variant-setup | Variant setup | /variants/:id | src/features/variants/VariantSetup.tsx | default | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| variant-play | Variant play | /variants/:id/play | src/features/variants/VariantPlay.tsx | playing | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| puzzles-hub | Puzzles hub | /puzzles | src/features/puzzles/PuzzlesHub.tsx | default | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| puzzle-rated | Puzzle rated | /puzzles/rated | src/features/puzzles/PuzzleRated.tsx, src/features/puzzles/PuzzleBoard.tsx | loading, playing, solved, failed | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| puzzle-daily | Puzzle daily | /puzzles/daily | src/features/puzzles/PuzzleRated.tsx | loading, playing, solved | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| puzzle-rush | Puzzle rush/streak | /puzzles/rush/:mode | src/features/puzzles/PuzzleRush.tsx | playing, game-over | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| puzzle-mistakes | Puzzle mistakes | /puzzles/mistakes | src/features/puzzles/PuzzleMistakes.tsx | empty, reviewing | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| puzzle-review | Puzzle review | /puzzles/review | src/features/puzzles/PuzzleReview.tsx | empty, reviewing | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| puzzle-opening | Opening puzzle | /puzzles/opening/:slug | src/features/puzzles/PuzzleOpening.tsx, src/features/puzzles/PuzzleBoard.tsx | loading, playing, solved, failed, none | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| openings-hub | Openings hub (explore/mine/courses/traps) | /openings | src/features/openings/Openings.tsx, src/features/explore/ExploreTab.tsx, src/features/curriculum/CourseCatalog.tsx, src/features/traps/TrapsPanel.tsx | default, search, empty | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| course-page | Course page | /courses/:slug | src/features/curriculum/CoursePage.tsx, src/features/curriculum/CourseInsights.tsx | loading, loaded, error, offline | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| course-lesson | Course lesson | /courses/:slug/lesson/:lessonId | src/features/curriculum/CourseLesson.tsx, src/features/openings/OpeningLesson.tsx | loading, learn, practice, complete | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| curriculum | Curriculum | /curriculum | src/features/curriculum/Curriculum.tsx | default | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| lessons | Lessons list | /lessons | src/features/lessons/Lessons.tsx | default, empty | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| lesson-player | Lesson player | /lessons/:id | src/features/lessons/LessonPlayer.tsx | playing, complete | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| endgames | Endgames list | /endgames | src/features/endgames/Endgames.tsx | default | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| endgame-player | Endgame player | /endgames/:id | src/features/endgames/EndgamePlayer.tsx | demo, practice, complete | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| analysis | Analysis | /analysis | src/features/analysis/Analysis.tsx | default, engine-on | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| games | Games / review list | /games | src/features/profile/Games.tsx | default, empty | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| review | Game review | /review/:id | src/features/review/Review.tsx | loading, summary, moves, error | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| import | Import | /import | src/features/import/Import.tsx | default, loading, error | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| profile | Profile / Me | /profile | src/features/profile/Profile.tsx | default | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| settings | Settings | /settings | src/features/profile/SettingsPage.tsx | default | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| goals | Goals | /goals | src/features/goals/Goals.tsx | default | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| training | Training hub | /training | src/features/weaknesses/Training.tsx | default, empty | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| opening-trainer | Opening trainer | /openings/trainer/:color | src/features/openings/OpeningTrainer.tsx | default | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| opening-lesson | Opening lesson (pack) | /openings/lesson/:packId | src/features/openings/OpeningLesson.tsx | learn, practice | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| manual-opening-editor | Manual opening editor | /openings/create | src/features/openings/ManualOpeningEditor.tsx | editing | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| manual-opening-detail | Manual opening detail | /openings/mine/:openingId | src/features/openings/ManualOpeningDetail.tsx | default | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| manual-opening-player | Manual opening player | /openings/mine/:openingId/:lineId | src/features/openings/ManualOpeningPlayer.tsx | playing | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| clone-manager | Clone manager | /clones | src/features/clone/CloneManager.tsx | default | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| not-found | Not found | * | src/ui/NotFound.tsx | default | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| layout-nav | Global layout/navigation | * | src/ui/Layout.tsx, src/ui/routes.ts, src/ui/HubTabs.tsx, src/ui/kit.tsx | default, mobile, desktop | IMPLEMENTED - VISUAL VERIFICATION PENDING |
| final-review | Application-wide consistency, journeys and regression audit | - | all | all | IMPLEMENTED - VISUAL VERIFICATION PENDING |
