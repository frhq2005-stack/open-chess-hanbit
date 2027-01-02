# Screen Inventory

| ID | Screen | Routes | Files | States | Status |
|---|---|---|---|---|---|
| home | Home / Today | / | src/features/home/Home.tsx | default, loading, due, empty | IMPLEMENTED |
| play-hub | Play hub | /play | src/features/play/PlayHub.tsx | default | IMPLEMENTED |
| play-bot | Play vs bot | /play/bot/:botId | src/features/play/PlayBot.tsx | setup, playing, game-over | IMPLEMENTED (v2 deep pass) |
| play-local | Play local | /play/local | src/features/play/PlayLocal.tsx | setup, playing | IMPLEMENTED (v2 deep pass) |
| league | League | /league | src/features/league/LeagueScreen.tsx | default | IMPLEMENTED (v2 deep pass) |
| variants-hub | Variants hub | /variants | src/features/variants/VariantsHub.tsx | default | IMPLEMENTED (v2 deep pass) |
| variant-setup | Variant setup | /variants/:id | src/features/variants/VariantSetup.tsx | default | IMPLEMENTED (v2 deep pass) |
| variant-play | Variant play | /variants/:id/play | src/features/variants/VariantPlay.tsx | playing | IMPLEMENTED (v2 deep pass) |
| puzzles-hub | Puzzles hub | /puzzles | src/features/puzzles/PuzzlesHub.tsx | default | IMPLEMENTED (v2 deep pass) |
| puzzle-rated | Puzzle rated | /puzzles/rated | src/features/puzzles/PuzzleRated.tsx, src/features/puzzles/PuzzleBoard.tsx | loading, playing, solved, failed | IMPLEMENTED (v2 deep pass) |
| puzzle-daily | Puzzle daily | /puzzles/daily | src/features/puzzles/PuzzleRated.tsx | loading, playing, solved | IMPLEMENTED (v2 deep pass) |
| puzzle-rush | Puzzle rush/streak | /puzzles/rush/:mode | src/features/puzzles/PuzzleRush.tsx | playing, game-over | IMPLEMENTED (v2 deep pass) |
| puzzle-mistakes | Puzzle mistakes | /puzzles/mistakes | src/features/puzzles/PuzzleMistakes.tsx | empty, reviewing | IMPLEMENTED (v2 deep pass) |
| puzzle-review | Puzzle review | /puzzles/review | src/features/puzzles/PuzzleReview.tsx | empty, reviewing | IMPLEMENTED (v2 deep pass) |
| puzzle-opening | Opening puzzle | /puzzles/opening/:slug | src/features/puzzles/PuzzleOpening.tsx, src/features/puzzles/PuzzleBoard.tsx | loading, playing, solved, failed, none | IMPLEMENTED (v2 deep pass) |
| openings-hub | Openings hub (explore/mine/courses/traps) | /openings | src/features/openings/Openings.tsx, src/features/explore/ExploreTab.tsx, src/features/curriculum/CourseCatalog.tsx, src/features/traps/TrapsPanel.tsx | default, search, empty | IMPLEMENTED (v2 deep pass) |
| course-page | Course page | /courses/:slug | src/features/curriculum/CoursePage.tsx, src/features/curriculum/CourseInsights.tsx | loading, loaded, error, offline | IMPLEMENTED (v2 deep pass) |
| course-lesson | Course lesson | /courses/:slug/lesson/:lessonId | src/features/curriculum/CourseLesson.tsx, src/features/openings/OpeningLesson.tsx | loading, learn, practice, complete | IMPLEMENTED (v2 deep pass) |
| curriculum | Curriculum | /curriculum | src/features/curriculum/Curriculum.tsx | default | IMPLEMENTED (v2 deep pass) |
| lessons | Lessons list | /lessons | src/features/lessons/Lessons.tsx | default, empty | IMPLEMENTED (v2 deep pass) |
| lesson-player | Lesson player | /lessons/:id | src/features/lessons/LessonPlayer.tsx | playing, complete | IMPLEMENTED (v2 deep pass) |
| endgames | Endgames list | /endgames | src/features/endgames/Endgames.tsx | default | IMPLEMENTED (v2 deep pass) |
| endgame-player | Endgame player | /endgames/:id | src/features/endgames/EndgamePlayer.tsx | demo, practice, complete | IMPLEMENTED (v2 deep pass) |
| analysis | Analysis | /analysis | src/features/analysis/Analysis.tsx | default, engine-on | IMPLEMENTED (v2 deep pass) |
| games | Games / review list | /games | src/features/profile/Games.tsx | default, empty | IMPLEMENTED (v2 deep pass) |
| review | Game review | /review/:id | src/features/review/Review.tsx | loading, summary, moves, error | IMPLEMENTED (v2 deep pass) |
| import | Import | /import | src/features/import/Import.tsx | default, loading, error | IMPLEMENTED (v2 deep pass) |
| profile | Profile / Me | /profile | src/features/profile/Profile.tsx | default | IMPLEMENTED (v2 deep pass) |
| settings | Settings | /settings | src/features/profile/SettingsPage.tsx | default | IMPLEMENTED (v2 deep pass) |
| goals | Goals | /goals | src/features/goals/Goals.tsx | default | IMPLEMENTED (v2 deep pass) |
| training | Training hub | /training | src/features/weaknesses/Training.tsx | default, empty | IMPLEMENTED (v2 deep pass) |
| opening-trainer | Opening trainer | /openings/trainer/:color | src/features/openings/OpeningTrainer.tsx | default | IMPLEMENTED (v2 deep pass) |
| opening-lesson | Opening lesson (pack) | /openings/lesson/:packId | src/features/openings/OpeningLesson.tsx | learn, practice | IMPLEMENTED (v2 deep pass) |
| manual-opening-editor | Manual opening editor | /openings/create | src/features/openings/ManualOpeningEditor.tsx | editing | IMPLEMENTED (v2 deep pass) |
| manual-opening-detail | Manual opening detail | /openings/mine/:openingId | src/features/openings/ManualOpeningDetail.tsx | default | IMPLEMENTED (v2 deep pass) |
| manual-opening-player | Manual opening player | /openings/mine/:openingId/:lineId | src/features/openings/ManualOpeningPlayer.tsx | playing | IMPLEMENTED (v2 deep pass) |
| clone-manager | Clone manager | /clones | src/features/clone/CloneManager.tsx | default | IMPLEMENTED (v2 deep pass) |
| not-found | Not found | * | src/ui/NotFound.tsx | default | IMPLEMENTED (v2 deep pass) |
| layout-nav | Global layout/navigation | * | src/ui/Layout.tsx, src/ui/routes.ts, src/ui/HubTabs.tsx, src/ui/kit.tsx | default, mobile, desktop | IMPLEMENTED (v2 deep pass) |
| final-review | Application-wide consistency, journeys and regression audit | - | all | all | IMPLEMENTED (v2 deep pass) |
