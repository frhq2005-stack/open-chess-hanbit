package app.hanbit.chess.core

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.ConcurrentHashMap
import kotlin.random.Random

data class PuzzleItem(
    val id: String,
    val fen: String,
    val moves: List<String>,
    val rating: Int,
    val themes: List<String>,
)

data class OpeningCatalogItem(
    val id: String,
    val name: String,
    val family: String,
    val eco: String,
    val color: String,
    val summary: String,
    val chapters: Int,
    val positions: Int,
)

data class OpeningInfo(
    val eco: String,
    val name: String,
    val movesSan: String,
)

data class LessonStep(
    val fen: String,
    val prompt: String,
    val expectedUcis: List<String>,
    val alsoUcis: List<String> = emptyList(),
)

data class LessonItem(
    val id: String,
    val category: String,
    val title: String,
    val intro: String,
    val steps: List<LessonStep>,
)

val HANBIT_PIECE_SETS = listOf(
    "cburnett", "staunty", "fresca", "tatiana",
    "maestro", "california", "cardinal", "chessnut", "gioco",
)

val HANBIT_SOUND_PACKS = listOf("wood", "piano", "futuristic", "nes")

val HANBIT_LANGUAGES = listOf(
    "en" to "English",
    "es" to "Español",
    "fr" to "Français",
    "it" to "Italiano",
    "zh" to "中文",
    "ja" to "日本語",
    "pl" to "Polski",
    "tr" to "Türkçe",
)

val PUZZLE_THEMES = listOf(
    "all" to "All",
    "mateIn1" to "Mate in 1",
    "mateIn2" to "Mate in 2",
    "fork" to "Fork",
    "pin" to "Pin",
    "skewer" to "Skewer",
    "discoveredAttack" to "Discovered",
    "sacrifice" to "Sacrifice",
    "endgame" to "Endgame",
    "backRankMate" to "Back Rank",
)

/**
 * Zero-network offline repository backed by the bundled real assets:
 * - 104,000 rated CC0 Lichess puzzles across 26 rating buckets (`400..2900`)
 * - Full `openings.json` EPD lookup & `opening-catalog.json`
 * - Curated guided Lessons & Essential Endgames
 * - 8-language i18n JSON strings
 */
class AssetRepository(private val context: Context) {
    private val puzzleBuckets = ConcurrentHashMap<Int, List<PuzzleItem>>()
    private var openingsMap: Map<String, OpeningInfo>? = null
    private var catalogCache: List<OpeningCatalogItem>? = null
    private val i18nCache = ConcurrentHashMap<String, JSONObject>()

    private fun bucketFor(rating: Int): Int =
        ((rating.coerceIn(400, 2999)) / 100) * 100

    suspend fun loadPuzzleBucket(rating: Int): List<PuzzleItem> = withContext(Dispatchers.IO) {
        val bucket = bucketFor(rating)
        puzzleBuckets[bucket]?.let { return@withContext it }
        val text = runCatching {
            context.assets.open("data/puzzles/r$bucket.json").bufferedReader().use { it.readText() }
        }.getOrNull() ?: return@withContext emptyList()
        val arr = JSONArray(text)
        val list = buildList(arr.length()) {
            for (i in 0 until arr.length()) {
                val row = arr.getJSONArray(i)
                add(
                    PuzzleItem(
                        id = row.getString(0),
                        fen = row.getString(1),
                        moves = row.getString(2).split(' ').filter { it.isNotBlank() },
                        rating = row.getInt(3),
                        themes = row.getString(4).split(' ').filter { it.isNotBlank() },
                    )
                )
            }
        }
        puzzleBuckets[bucket] = list
        list
    }

    suspend fun nextPuzzle(targetRating: Int, theme: String = "all", excludeId: String? = null): PuzzleItem? {
        val bucket = loadPuzzleBucket(targetRating)
        if (bucket.isEmpty()) return null
        val candidates = if (theme == "all") bucket else bucket.filter { theme in it.themes }
        val pool = if (candidates.isNotEmpty()) candidates else bucket
        val filtered = if (excludeId != null && pool.size > 1) pool.filter { it.id != excludeId } else pool
        return filtered[Random.nextInt(filtered.size)]
    }

    suspend fun dailyPuzzle(): PuzzleItem? = withContext(Dispatchers.IO) {
        val bucket = loadPuzzleBucket(1400)
        if (bucket.isEmpty()) return@withContext null
        val daySeed = System.currentTimeMillis() / 86_400_000L
        bucket[(daySeed % bucket.size).toInt().coerceIn(0, bucket.lastIndex)]
    }

    suspend fun loadOpeningsMap(): Map<String, OpeningInfo> = withContext(Dispatchers.IO) {
        openingsMap?.let { return@withContext it }
        val text = runCatching {
            context.assets.open("data/openings.json").bufferedReader().use { it.readText() }
        }.getOrNull() ?: return@withContext emptyMap()
        val obj = JSONObject(text)
        val map = HashMap<String, OpeningInfo>(obj.length())
        val keys = obj.keys()
        while (keys.hasNext()) {
            val k = keys.next()
            val arr = obj.getJSONArray(k)
            map[k] = OpeningInfo(
                eco = arr.optString(0, ""),
                name = arr.optString(1, ""),
                movesSan = arr.optString(2, ""),
            )
        }
        openingsMap = map
        map
    }

    suspend fun lookupOpeningByFen(fen: String): OpeningInfo? {
        val epdKey = fen.trim().split(Regex("\\s+")).take(4).joinToString(" ")
        return loadOpeningsMap()[epdKey]
    }

    suspend fun loadOpeningCatalog(): List<OpeningCatalogItem> = withContext(Dispatchers.IO) {
        catalogCache?.let { return@withContext it }
        val text = runCatching {
            context.assets.open("data/opening-catalog.json").bufferedReader().use { it.readText() }
        }.getOrNull() ?: return@withContext emptyList()
        val arr = JSONArray(text)
        val out = buildList(arr.length()) {
            for (i in 0 until arr.length()) {
                val o = arr.getJSONObject(i)
                val summaryObj = o.optJSONObject("summary")
                val statsObj = o.optJSONObject("stats")
                add(
                    OpeningCatalogItem(
                        id = o.optString("id"),
                        name = o.optString("name"),
                        family = o.optString("family"),
                        eco = o.optString("eco"),
                        color = o.optString("color", "w"),
                        summary = summaryObj?.optString("en").orEmpty(),
                        chapters = statsObj?.optInt("chapters", 0) ?: 0,
                        positions = statsObj?.optInt("positions", 0) ?: 0,
                    )
                )
            }
        }
        catalogCache = out
        out
    }

    suspend fun searchOpenings(query: String, limit: Int = 40): List<OpeningInfo> = withContext(Dispatchers.IO) {
        val q = query.trim().lowercase()
        val all = loadOpeningsMap().values
        if (q.isEmpty()) return@withContext all.take(limit)
        all.asSequence()
            .filter { it.name.lowercase().contains(q) || it.eco.lowercase().contains(q) }
            .take(limit)
            .toList()
    }

    fun i18nString(lang: String, keyPath: String, fallback: String): String {
        val root = i18nCache.getOrPut(lang) {
            runCatching {
                context.assets.open("i18n/$lang.json").bufferedReader().use { JSONObject(it.readText()) }
            }.getOrElse { JSONObject() }
        }
        var cur: Any? = root
        for (part in keyPath.split('.')) {
            cur = (cur as? JSONObject)?.opt(part) ?: return fallback
        }
        return (cur as? String)?.takeIf { it.isNotBlank() } ?: fallback
    }

    /** Interactive lessons & essential endgames derived directly from the repo's curriculum. */
    val lessons: List<LessonItem> = listOf(
        LessonItem(
            id = "hanging-pieces",
            category = "Basics",
            title = "Capture undefended pieces",
            intro = "Before every move, spot enemy pieces that nothing defends.",
            steps = listOf(
                LessonStep("4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1", "Black's queen sits undefended on your file. Capture it!", listOf("d1d5")),
                LessonStep("4k3/8/8/2r5/8/1N6/8/4K3 w - - 0 1", "Your knight can capture an undefended rook.", listOf("b3c5")),
            ),
        ),
        LessonItem(
            id = "mate-in-one",
            category = "Checkmates",
            title = "Mate in one",
            intro = "Checkmate traps the enemy king with no escape, block, or capture.",
            steps = listOf(
                LessonStep("6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1", "Back rank mate! Black's king is trapped by its own pawns.", listOf("a1a8")),
                LessonStep("r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4", "Only the king defends f7. Queen and bishop attack together.", listOf("h5f7")),
            ),
        ),
        LessonItem(
            id = "smothered-mate",
            category = "Checkmates",
            title = "Smothered mate",
            intro = "When the king is boxed in by its own pieces, a knight mates alone.",
            steps = listOf(
                LessonStep("6rk/6pp/8/5N2/8/8/8/6K1 w - - 0 1", "Deliver the knight checkmate to the trapped king on h8.", listOf("f5h6", "h6f7")),
            ),
        ),
        LessonItem(
            id = "queen-endgame",
            category = "Endgames",
            title = "Queen checkmate box",
            intro = "Keep your queen a knight's move away to shrink the enemy king's box.",
            steps = listOf(
                LessonStep("8/8/8/2k5/8/8/8/3QK3 w - - 0 1", "Put the queen a knight's move from the king to box it in.", listOf("d1d3")),
                LessonStep("8/8/8/4k3/8/3Q4/8/4K3 w - - 0 1", "The king stepped up. Copy it with your queen!", listOf("d3d4")),
            ),
        ),
        LessonItem(
            id = "rook-opposition",
            category = "Endgames",
            title = "Back-rank cutoff & rook mate",
            intro = "Slice the board with your rook so the enemy king cannot cross.",
            steps = listOf(
                LessonStep("4k3/8/4K3/8/8/8/R7/8 w - - 0 1", "Deliver checkmate along the back rank!", listOf("a2a8")),
            ),
        ),
        LessonItem(
            id = "fork-tactics",
            category = "Tactics",
            title = "Royal knight fork",
            intro = "Attack two high-value targets at once with a single knight leap.",
            steps = listOf(
                LessonStep("r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1", "Fork the king and the rook on a8!", listOf("d5c7")),
            ),
        ),
    )
}
