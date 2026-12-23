package app.hanbit.chess.core

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

data class ReviewTargetGame(
    val gameId: Long? = null,
    val white: String = "White",
    val black: String = "Black",
    val result: String = "*",
    val startFen: String = START_FEN,
    val fens: List<String> = listOf(START_FEN),
    val sans: List<String> = emptyList(),
    val ucis: List<String> = emptyList(),
)

/** Shared reactive state across Compose screens (game -> review handoff, ratings, history). */
class HanbitAppState(private val db: GameDatabase) {
    private val _reviewGame = MutableStateFlow<ReviewTargetGame?>(null)
    val reviewGame: StateFlow<ReviewTargetGame?> = _reviewGame.asStateFlow()

    private val _puzzleRating = MutableStateFlow(db.currentRating("puzzle", 1200))
    val puzzleRating: StateFlow<Int> = _puzzleRating.asStateFlow()

    private val _leagueRating = MutableStateFlow(db.currentRating("league", 1200))
    val leagueRating: StateFlow<Int> = _leagueRating.asStateFlow()

    private val _sprintBest = MutableStateFlow(db.getProgress("sprint_best", "0").toIntOrNull() ?: 0)
    val sprintBest: StateFlow<Int> = _sprintBest.asStateFlow()

    private val _savedGames = MutableStateFlow(db.listGames())
    val savedGames: StateFlow<List<SavedGameRecord>> = _savedGames.asStateFlow()

    private val _completedLessons = MutableStateFlow(db.completedLessonIds())
    val completedLessons: StateFlow<Set<String>> = _completedLessons.asStateFlow()

    fun setReviewTarget(game: ReviewTargetGame) {
        _reviewGame.value = game
    }

    fun refreshGames() {
        _savedGames.value = db.listGames()
    }

    fun updatePuzzleRating(newRating: Int) {
        val clamped = newRating.coerceIn(400, 3000)
        _puzzleRating.value = clamped
        db.recordRating("puzzle", clamped.toDouble())
    }

    fun updateSprintBest(score: Int) {
        if (score > _sprintBest.value) {
            _sprintBest.value = score
            db.setProgress("sprint_best", score.toString())
        }
    }

    fun updateLeagueRating(newRating: Int) {
        val clamped = newRating.coerceIn(100, 3200)
        _leagueRating.value = clamped
        db.recordRating("league", clamped.toDouble())
    }

    fun markLessonComplete(id: String) {
        db.markLessonDone(id)
        _completedLessons.value = db.completedLessonIds()
    }
}
