package app.hanbit.chess.core

import org.json.JSONObject

/**
 * JNI bridge to the Rust `libhanbit_ffi.so` library (`hanbit-core` + `hanbit-engine`).
 *
 * Notice: all heavy logic (move gen, PGN parsing, Lichess win%/accuracy, brilliant/blunder
 * grading, engine routing, dual Stockfish+Reckless consensus, hardware budgeting) runs in
 * compiled ARM64 Rust — zero JS, zero WebView, zero GC pauses.
 */
object HanbitNative {
    val isLoaded: Boolean = try {
        System.loadLibrary("hanbit_ffi")
        true
    } catch (_: UnsatisfiedLinkError) {
        false
    }

    external fun legalMovesJson(fen: String): String
    external fun playUciJson(fen: String, uci: String): String
    external fun parsePgnJson(pgn: String): String
    external fun routeEnginesJson(
        fen: String,
        variant: String,
        eloLimit: Int,
        hasSf: Boolean,
        hasRk: Boolean,
        hasFairy: Boolean,
        mode: String,
    ): String

    external fun dualConsensusJson(
        sfBest: String,
        sfCp: Int,
        sfDepth: Int,
        rkBest: String,
        rkCp: Int,
        rkDepth: Int,
    ): String

    external fun hardwareBudgetJson(
        cores: Int,
        ramMb: Int,
        batterySaver: Boolean,
        throttled: Boolean,
    ): String

    external fun classifyMoveJson(
        fenBefore: String,
        fenAfter: String,
        uci: String,
        bestUci: String,
        cpBefore: Int,
        cpAfter: Int,
        secondCp: Int,
        hasSecond: Boolean,
    ): String

    fun legalMoves(fen: String): PositionInfo? {
        if (!isLoaded) return null
        val obj = runCatching { JSONObject(legalMovesJson(fen)) }.getOrNull() ?: return null
        if (!obj.optBoolean("ok", false)) return null
        val arr = obj.getJSONArray("moves")
        val moves = buildList(arr.length()) {
            for (i in 0 until arr.length()) {
                val m = arr.getJSONObject(i)
                add(
                    LegalMove(
                        uci = m.getString("uci"),
                        san = m.getString("san"),
                        from = m.getString("from"),
                        to = m.getString("to"),
                        promotion = if (m.isNull("promotion")) null else m.getString("promotion"),
                        isEnPassant = m.optBoolean("ep", false),
                        isCastling = m.optBoolean("castling", false),
                    )
                )
            }
        }
        return PositionInfo(
            fen = obj.getString("fen"),
            turn = obj.getString("turn").firstOrNull() ?: 'w',
            inCheck = obj.optBoolean("inCheck", false),
            checkmate = obj.optBoolean("checkmate", false),
            stalemate = obj.optBoolean("stalemate", false),
            insufficient = obj.optBoolean("insufficient", false),
            standardEngineTakes = obj.optBoolean("standardEngineTakes", true),
            material = obj.optInt("material", 0),
            moves = moves,
        )
    }

    fun playUci(fen: String, uci: String): Pair<String, String>? {
        if (!isLoaded) return null
        val obj = runCatching { JSONObject(playUciJson(fen, uci)) }.getOrNull() ?: return null
        if (!obj.optBoolean("ok", false)) return null
        return obj.getString("fen") to obj.getString("san")
    }

    fun routeEngines(
        fen: String,
        variant: String = "",
        eloLimit: Int = 0,
        hasSf: Boolean,
        hasRk: Boolean,
        hasFairy: Boolean,
        mode: EngineMode,
    ): List<EngineKind> {
        if (!isLoaded) {
            return buildList {
                if (variant.isNotEmpty()) {
                    if (hasFairy) add(EngineKind.FAIRY)
                } else when (mode) {
                    EngineMode.DUAL -> {
                        if (hasSf) add(EngineKind.STOCKFISH)
                        if (hasRk) add(EngineKind.RECKLESS)
                    }
                    EngineMode.RECKLESS -> if (hasRk) add(EngineKind.RECKLESS) else if (hasSf) add(EngineKind.STOCKFISH)
                    EngineMode.FAIRY -> if (hasFairy) add(EngineKind.FAIRY)
                    EngineMode.AUTO, EngineMode.STOCKFISH -> {
                        if (hasSf) add(EngineKind.STOCKFISH) else if (hasRk) add(EngineKind.RECKLESS)
                    }
                }
            }
        }
        val obj = JSONObject(routeEnginesJson(fen, variant, eloLimit, hasSf, hasRk, hasFairy, mode.id))
        val arr = obj.getJSONArray("engines")
        return buildList {
            for (i in 0 until arr.length()) {
                EngineKind.fromId(arr.getString(i))?.let(::add)
            }
        }
    }

    fun dualConsensus(sf: PvLine, rk: PvLine): DualConsensus {
        val sfBest = sf.pv.firstOrNull().orEmpty()
        val rkBest = rk.pv.firstOrNull().orEmpty()
        val sfCp = sf.score.cp ?: if ((sf.score.mate ?: 0) >= 0) 9900 else -9900
        val rkCp = rk.score.cp ?: if ((rk.score.mate ?: 0) >= 0) 9900 else -9900
        if (!isLoaded) {
            val avg = (sfCp + rkCp) / 2
            val delta = kotlin.math.abs(sf.score.whiteWinPercent() - rk.score.whiteWinPercent()).toDouble()
            return DualConsensus(
                consensusCp = avg,
                consensusText = Score(cp = avg).display(),
                movesAgree = sfBest == rkBest && sfBest.isNotEmpty(),
                winDelta = delta,
                criticalDisagreement = sfBest != rkBest && delta >= 7.5,
                stockfishLine = sf,
                recklessLine = rk,
            )
        }
        val obj = JSONObject(dualConsensusJson(sfBest, sfCp, sf.depth, rkBest, rkCp, rk.depth))
        return DualConsensus(
            consensusCp = obj.getInt("consensusCp"),
            consensusText = obj.getString("consensusText"),
            movesAgree = obj.getBoolean("movesAgree"),
            winDelta = obj.getDouble("winDelta"),
            criticalDisagreement = obj.getBoolean("criticalDisagreement"),
            stockfishLine = sf,
            recklessLine = rk,
        )
    }

    fun classifyMove(
        fenBefore: String,
        fenAfter: String,
        uci: String,
        bestUci: String,
        cpBefore: Int,
        cpAfter: Int,
        secondCp: Int? = null,
    ): MoveReviewResult? {
        if (!isLoaded) return null
        val obj = JSONObject(
            classifyMoveJson(fenBefore, fenAfter, uci, bestUci, cpBefore, cpAfter, secondCp ?: 0, secondCp != null)
        )
        if (!obj.optBoolean("ok", false)) return null
        return MoveReviewResult(
            quality = MoveQuality.fromId(obj.getString("quality")),
            symbol = obj.optString("symbol", ""),
            loss = obj.optDouble("loss", 0.0),
            accuracy = obj.optDouble("accuracy", 100.0),
            bestSan = obj.optString("bestSan", ""),
            ratingEstimate = obj.optInt("ratingEstimate", 1500),
        )
    }
}
