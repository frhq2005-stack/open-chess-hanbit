package app.hanbit.chess.core

const val START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"

enum class EngineKind(val id: String, val displayName: String, val libName: String) {
    STOCKFISH("stockfish", "Stockfish 19", "libstockfish.so"),
    RECKLESS("reckless", "Reckless", "libreckless.so"),
    FAIRY("fairy_stockfish", "Fairy-Stockfish", "libfairy_stockfish.so"),
    ;

    companion object {
        fun fromId(id: String): EngineKind? = entries.firstOrNull { it.id == id }
    }
}

enum class EngineMode(val id: String, val label: String) {
    AUTO("auto", "Auto"),
    STOCKFISH("stockfish", "Stockfish"),
    RECKLESS("reckless", "Reckless"),
    DUAL("dual", "Dual Consensus"),
    FAIRY("fairy", "Fairy"),
}

enum class BoardTheme(val id: String, val label: String, val lightHex: Long, val darkHex: Long) {
    GREEN("green", "Green", 0xFFEEEED2, 0xFF769656),
    BROWN("brown", "Brown", 0xFFF0D9B5, 0xFFB58863),
    BLUE("blue", "Blue", 0xFFDEE3E6, 0xFF8CA2AD),
    GRAY("gray", "Gray", 0xFFDADADA, 0xFF888888),
    PURPLE("purple", "Purple", 0xFFC4B8D5, 0xFF55416F),
}

enum class AppThemeMode(val id: String, val label: String) {
    DARK("dark", "Dark"),
    LIGHT("light", "Light"),
    SYSTEM("system", "System"),
}

enum class MoveQuality(
    val id: String,
    val label: String,
    val symbol: String,
    val colorHex: Long,
) {
    BRILLIANT("brilliant", "Brilliant", "!!", 0xFF1BADA6),
    GREAT("great", "Great", "!", 0xFF5C8BB0),
    BEST("best", "Best", "★", 0xFF81B64C),
    EXCELLENT("excellent", "Excellent", "●", 0xFF96BC4B),
    GOOD("good", "Good", "○", 0xFF96AF8B),
    BOOK("book", "Book", "📖", 0xFFA88865),
    INACCURACY("inaccuracy", "Inaccuracy", "?!", 0xFFF7C631),
    MISTAKE("mistake", "Mistake", "?", 0xFFE58F2A),
    MISS("miss", "Miss", "×", 0xFFFF6B6B),
    BLUNDER("blunder", "Blunder", "??", 0xFFCA3431),
    FORCED("forced", "Forced", "→", 0xFF989795),
    ;

    companion object {
        fun fromId(id: String): MoveQuality = entries.firstOrNull { it.id == id } ?: GOOD
    }
}

data class LegalMove(
    val uci: String,
    val san: String,
    val from: String,
    val to: String,
    val promotion: String? = null,
    val isEnPassant: Boolean = false,
    val isCastling: Boolean = false,
)

data class PositionInfo(
    val fen: String,
    val turn: Char,
    val inCheck: Boolean,
    val checkmate: Boolean,
    val stalemate: Boolean,
    val insufficient: Boolean,
    val standardEngineTakes: Boolean,
    val material: Int,
    val moves: List<LegalMove>,
)

data class Score(
    val cp: Int? = null,
    val mate: Int? = null,
) {
    fun display(): String {
        if (mate != null) {
            return when {
                mate == 0 -> "#"
                mate > 0 -> "M$mate"
                else -> "-M${-mate}"
            }
        }
        val v = (cp ?: 0) / 100.0
        val fmt = if (kotlin.math.abs(v) >= 9.95) "%.0f" else "%.1f"
        val txt = String.format(java.util.Locale.US, fmt, kotlin.math.abs(v))
        if (txt.toDoubleOrNull() == 0.0) return "0.0"
        return if (v > 0) "+$txt" else "-$txt"
    }

    fun whiteWinPercent(): Float {
        if (mate != null) return if (mate >= 0) 100f else 0f
        val c = (cp ?: 0).coerceIn(-1000, 1000).toDouble()
        return (50.0 + 50.0 * (2.0 / (1.0 + kotlin.math.exp(-0.00368208 * c)) - 1.0)).toFloat()
    }
}

data class PvLine(
    val multipv: Int,
    val depth: Int,
    val score: Score,
    val pv: List<String>,
    val nps: Long? = null,
    val engine: EngineKind = EngineKind.STOCKFISH,
)

data class DualConsensus(
    val consensusCp: Int,
    val consensusText: String,
    val movesAgree: Boolean,
    val winDelta: Double,
    val criticalDisagreement: Boolean,
    val stockfishLine: PvLine? = null,
    val recklessLine: PvLine? = null,
)

data class MoveReviewResult(
    val quality: MoveQuality,
    val symbol: String,
    val loss: Double,
    val accuracy: Double,
    val bestSan: String,
    val ratingEstimate: Int,
)

data class BoardArrow(
    val from: String,
    val to: String,
    val colorHex: Long = 0xCC81B64C,
)

data class SquareBadge(
    val square: String,
    val quality: MoveQuality,
)

data class VariantSpec(
    val id: String,
    val name: String,
    val family: String,
    val engineName: String,
    val startFen: String,
    val files: Int = 8,
    val ranks: Int = 8,
)

val HANBIT_VARIANTS = listOf(
    VariantSpec("gardner", "Gardner", "Mini", "gardner", "rnbqk/ppppp/5/PPPPP/RNBQK w - - 0 1", 5, 5),
    VariantSpec("losalamos", "Los Alamos", "Mini", "losalamos", "rnqknr/pppppp/6/6/PPPPPP/RNQKNR w - - 0 1", 6, 6),
    VariantSpec("microchess", "Microchess", "Mini", "microchess", "rbnk/p3/4/3P/RBNK w - - 0 1", 4, 5),
    VariantSpec("petty", "Petty Chess", "Mini", "petty", "qkbnr/ppppp/5/5/PPPPP/QKBNR w - - 0 1", 5, 6),
    VariantSpec("capablanca", "Capablanca", "Pieces", "capablanca", "rnabqkbcnr/pppppppppp/10/10/10/10/PPPPPPPPPP/RNABQKBCNR w KQkq - 0 1", 10, 8),
    VariantSpec("amazon", "Amazon", "Pieces", "amazon", "rnbakbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBAKBNR w KQkq - 0 1"),
    VariantSpec("almost", "Almost Chess", "Pieces", "almost", "rnbckbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBCKBNR w KQkq - 0 1"),
    VariantSpec("knightmate", "Knightmate", "Pieces", "knightmate", "rmbqkbmr/pppppppp/8/8/8/8/PPPPPPPP/RMBQKBMR w KQkq - 0 1"),
    VariantSpec("horde", "Horde", "Armies", "horde", "rnbqkbnr/pppppppp/8/1PP2PP1/PPPPPPPP/PPPPPPPP/PPPPPPPP/PPPPPPPP w kq - 0 1"),
    VariantSpec("maharajah", "Maharajah", "Armies", "maharajah", "rnbqkbnr/pppppppp/8/8/8/8/8/4M3 w kq - 0 1"),
    VariantSpec("peasant", "Peasants' Revolt", "Armies", "peasant", "1nn1k1n1/4p3/8/8/8/8/PPPPPPPP/4K3 w - - 0 1"),
    VariantSpec("weak", "Weak!", "Armies", "weak", "nnnnknnn/pppppppp/2p2p2/1pppppp1/8/8/PPPPPPPP/RNBQKBNR w KQ - 0 1"),
    VariantSpec("brigade", "Light Brigade", "Armies", "brigade", "nnnnknnn/pppppppp/8/8/8/8/PPPPPPPP/1Q1QK1Q1 w - - 0 1"),
    VariantSpec("kingofthehill", "King of the Hill", "Rules", "kingofthehill", START_FEN),
    VariantSpec("threecheck", "Three-Check", "Rules", "3check", "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 3+3 0 1"),
    VariantSpec("atomic", "Atomic", "Rules", "atomic", START_FEN),
    VariantSpec("antichess", "Antichess", "Rules", "antichess", "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - - 0 1"),
    VariantSpec("racingkings", "Racing Kings", "Rules", "racingkings", "8/8/8/8/8/8/krbnNBRK/qrbnNBRQ w - - 0 1"),
)

data class BotPersona(
    val id: String,
    val name: String,
    val elo: Int,
    val group: String,
    val tagline: String,
    val preferredEngine: EngineKind? = null,
)

val HANBIT_BOTS = listOf(
    BotPersona("pip", "Pip", 250, "Beginner", "Just learned how the knight jumps."),
    BotPersona("lola", "Lola", 400, "Beginner", "Brings the queen out early."),
    BotPersona("teo", "Teo", 600, "Beginner", "Local club Saturday player."),
    BotPersona("marga", "Marga", 800, "Intermediate", "Loves closed positions and patience."),
    BotPersona("ivan", "Iván", 1100, "Intermediate", "Tactical opportunist."),
    BotPersona("elena", "Elena", 1500, "Advanced", "Sharp opening preparation."),
    BotPersona("stockfish-2200", "Stockfish Club", 2200, "Master", "Strength-limited Stockfish 19.", EngineKind.STOCKFISH),
    BotPersona("stockfish-max", "Stockfish 19", 3600, "Engine", "Full-strength native ARM64 Stockfish.", EngineKind.STOCKFISH),
    BotPersona("reckless-max", "Reckless NNUE", 3800, "Engine", "Pure-Rust super-GM engine with a dynamic style.", EngineKind.RECKLESS),
    BotPersona("fairy-variant", "Fairy Master", 2600, "Engine", "Specialist in all 18 chess variants.", EngineKind.FAIRY),
)
