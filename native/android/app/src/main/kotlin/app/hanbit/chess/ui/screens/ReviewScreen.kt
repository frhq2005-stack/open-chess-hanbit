package app.hanbit.chess.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.hanbit.chess.core.AssetRepository
import app.hanbit.chess.core.BoardArrow
import app.hanbit.chess.core.EngineKind
import app.hanbit.chess.core.EngineMode
import app.hanbit.chess.core.EngineService
import app.hanbit.chess.core.GameDatabase
import app.hanbit.chess.core.HanbitAppState
import app.hanbit.chess.core.HanbitNative
import app.hanbit.chess.core.HanbitPreferences
import app.hanbit.chess.core.MoveQuality
import app.hanbit.chess.core.MoveReviewResult
import app.hanbit.chess.core.PieceCache
import app.hanbit.chess.core.START_FEN
import app.hanbit.chess.core.Score
import app.hanbit.chess.core.SquareBadge
import app.hanbit.chess.ui.components.BoardCanvas
import app.hanbit.chess.ui.components.EvalGraph
import app.hanbit.chess.ui.components.EvalPoint
import app.hanbit.chess.ui.components.MoveStrip
import app.hanbit.chess.ui.components.QualityBadge
import app.hanbit.chess.ui.theme.LocalHanbitColors
import kotlinx.coroutines.flow.lastOrNull
import kotlinx.coroutines.launch

/**
 * Real offline Game Review screen:
 * - Runs native Stockfish (or Dual Stockfish + Reckless consensus!) across every ply
 * - Renders interactive `EvalGraph` (tap/scrub to seek any move!)
 * - Computes White & Black accuracy % and grades every move in Rust
 * - Shows corner quality badges + green best-move / teal Reckless arrows
 * - Persists accuracy to SQLite Games History and logs mistakes to Weaknesses
 */
@Composable
fun ReviewScreen(
    engineService: EngineService,
    prefs: HanbitPreferences,
    pieceCache: PieceCache,
    database: GameDatabase,
    appState: HanbitAppState,
    assetsRepo: AssetRepository,
) {
    val c = LocalHanbitColors.current
    val scope = rememberCoroutineScope()
    val prefState by prefs.state.collectAsState()
    val target by appState.reviewGame.collectAsState()

    val fens = target?.fens ?: listOf(START_FEN)
    val sans = target?.sans.orEmpty()
    val ucis = target?.ucis.orEmpty()

    var currentPly by remember(target) { mutableIntStateOf(0) }
    var isReviewing by remember(target) { mutableStateOf(false) }
    var progress by remember(target) { mutableIntStateOf(0) }
    var whiteAcc by remember(target) { mutableStateOf<Double?>(null) }
    var blackAcc by remember(target) { mutableStateOf<Double?>(null) }
    var statusText by remember(target) {
        mutableStateOf(if (target == null) "Play or import a game to review it" else "Ready to review ${sans.size} moves")
    }

    val evalPoints = remember(target) { mutableStateListOf<EvalPoint>() }
    val moveGrades = remember(target) { mutableStateListOf<MoveReviewResult>() }
    val bestMoves = remember(target) { mutableStateListOf<String>() }
    val recklessMoves = remember(target) { mutableStateListOf<String>() }

    val ready = engineService.availability().filter { it.installed }.map { it.kind }

    fun runFullReview() {
        val game = target ?: return
        if (game.ucis.isEmpty() || ready.isEmpty()) {
            statusText = "Install native Stockfish/Reckless via CI build to run engine review"
            return
        }
        isReviewing = true
        progress = 0
        evalPoints.clear()
        moveGrades.clear()
        bestMoves.clear()
        recklessMoves.clear()

        val useDual = prefState.engineMode == EngineMode.DUAL &&
            ready.contains(EngineKind.STOCKFISH) && ready.contains(EngineKind.RECKLESS)
        statusText = if (useDual) "Reviewing with Stockfish + Reckless consensus..." else "Reviewing with ${ready.first().displayName}..."

        scope.launch {
            try {
                val scores = mutableListOf<Int>()
                var prevBest = ""
                val wAccs = mutableListOf<Double>()
                val bAccs = mutableListOf<Double>()

                for (i in game.fens.indices) {
                    val fen = game.fens[i]
                    val (cp, bestUci, rkUci) = if (useDual) {
                        val dc = engineService.analyzeDualConsensus(fen, depth = 12)
                        Triple(
                            dc?.consensusCp ?: 0,
                            dc?.stockfishLine?.pv?.firstOrNull().orEmpty(),
                            dc?.recklessLine?.pv?.firstOrNull().orEmpty(),
                        )
                    } else {
                        val line = engineService.analyzeStream(ready.first(), fen, depth = 12, multipv = 1).lastOrNull()
                        Triple(line?.score?.cp ?: 0, line?.pv?.firstOrNull().orEmpty(), "")
                    }
                    scores.add(cp)
                    bestMoves.add(bestUci)
                    recklessMoves.add(rkUci)

                    if (i > 0) {
                        val uci = game.ucis[i - 1]
                        val grade = HanbitNative.classifyMove(
                            fenBefore = game.fens[i - 1],
                            fenAfter = fen,
                            uci = uci,
                            bestUci = prevBest,
                            cpBefore = scores[i - 1],
                            cpAfter = cp,
                        )
                        if (grade != null) {
                            moveGrades.add(grade)
                            val isWhiteMove = (i - 1) % 2 == 0
                            if (isWhiteMove) wAccs.add(grade.accuracy) else bAccs.add(grade.accuracy)
                            val phase = when {
                                i <= 16 -> "Opening"
                                i <= 48 -> "Middlegame"
                                else -> "Endgame"
                            }
                            database.recordWeakness(phase, grade.quality)
                        }
                        evalPoints.add(
                            EvalPoint(
                                ply = i,
                                whiteWinPercent = Score(cp = cp).whiteWinPercent(),
                                quality = moveGrades.lastOrNull()?.quality,
                            )
                        )
                    } else {
                        evalPoints.add(EvalPoint(ply = 0, whiteWinPercent = Score(cp = cp).whiteWinPercent()))
                    }

                    prevBest = bestUci
                    progress = (((i + 1) * 100) / game.fens.size).coerceIn(0, 100)
                }

                val wa = if (wAccs.isNotEmpty()) wAccs.average() else 100.0
                val ba = if (bAccs.isNotEmpty()) bAccs.average() else 100.0
                whiteAcc = wa
                blackAcc = ba
                game.gameId?.let {
                    database.updateGameAccuracy(it, wa, ba)
                    appState.refreshGames()
                }
                statusText = "Review complete!"
            } finally {
                isReviewing = false
            }
        }
    }

    val activeFen = fens.getOrElse(currentPly) { START_FEN }
    val activeGrade = if (currentPly > 0) moveGrades.getOrNull(currentPly - 1) else null
    val activeBest = if (currentPly > 0) bestMoves.getOrNull(currentPly - 1).orEmpty() else ""
    val activeRk = if (currentPly > 0) recklessMoves.getOrNull(currentPly - 1).orEmpty() else ""
    val lastMovePair = if (currentPly > 0 && currentPly - 1 < ucis.size) {
        val u = ucis[currentPly - 1]
        if (u.length >= 4) u.take(2) to u.drop(2).take(2) else null
    } else null

    val arrows = buildList {
        if (activeBest.length >= 4) add(BoardArrow(activeBest.take(2), activeBest.drop(2).take(2), 0xCC81B64C))
        if (activeRk.length >= 4 && activeRk != activeBest) add(BoardArrow(activeRk.take(2), activeRk.drop(2).take(2), 0xCC1BADA6))
    }
    val badges = buildList {
        if (activeGrade != null && lastMovePair != null) {
            add(SquareBadge(lastMovePair.second, activeGrade.quality))
        }
    }

    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Text("Game Review", color = c.text, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)

        Row(
            modifier = Modifier.fillMaxWidth().clip(MaterialTheme.shapes.medium).background(c.panel).padding(12.dp),
            horizontalArrangement = Arrangement.SpaceEvenly,
        ) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(target?.white?.uppercase() ?: "WHITE", color = c.text3, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                Text(
                    whiteAcc?.let { "%.1f%%".format(it) } ?: "—",
                    color = c.text,
                    style = MaterialTheme.typography.headlineLarge,
                    fontFamily = FontFamily.Monospace,
                    fontWeight = FontWeight.ExtraBold,
                )
            }
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(target?.black?.uppercase() ?: "BLACK", color = c.text3, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                Text(
                    blackAcc?.let { "%.1f%%".format(it) } ?: "—",
                    color = c.text,
                    style = MaterialTheme.typography.headlineLarge,
                    fontFamily = FontFamily.Monospace,
                    fontWeight = FontWeight.ExtraBold,
                )
            }
        }

        if (evalPoints.size >= 2) {
            EvalGraph(
                points = evalPoints,
                currentPly = currentPly,
                onSeekPly = { ply -> currentPly = ply.coerceIn(0, fens.lastIndex) },
            )
        }

        BoardCanvas(
            fen = activeFen,
            pieceCache = pieceCache,
            pieceSet = prefState.pieceSet,
            showCoords = prefState.showCoords,
            lastMove = lastMovePair,
            arrows = arrows,
            badges = badges,
        )

        MoveStrip(
            movesSan = sans,
            currentPly = currentPly,
            onSelectPly = { currentPly = it.coerceIn(0, fens.lastIndex) },
        )

        activeGrade?.let { g ->
            Row(
                modifier = Modifier.fillMaxWidth().clip(MaterialTheme.shapes.medium).background(c.panel).padding(12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                QualityBadge(g.quality)
                Column(horizontalAlignment = Alignment.End) {
                    Text(
                        if (g.bestSan.isNotBlank()) "Best: ${g.bestSan}" else "Accuracy ${"%.1f".format(g.accuracy)}%",
                        color = c.text,
                        fontWeight = FontWeight.Bold,
                        style = MaterialTheme.typography.bodySmall,
                    )
                    Text("Loss: ${"%.1f".format(g.loss)}% win", color = c.text3, style = MaterialTheme.typography.labelSmall)
                }
            }
        }

        if (isReviewing) {
            LinearProgressIndicator(progress = { progress / 100f }, modifier = Modifier.fillMaxWidth())
        }

        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(onClick = { if (currentPly > 0) currentPly-- }, modifier = Modifier.weight(0.6f)) {
                Text("‹", color = c.text, style = MaterialTheme.typography.titleMedium)
            }
            OutlinedButton(onClick = { if (currentPly < fens.lastIndex) currentPly++ }, modifier = Modifier.weight(0.6f)) {
                Text("›", color = c.text, style = MaterialTheme.typography.titleMedium)
            }
            Button(
                onClick = { runFullReview() },
                enabled = !isReviewing,
                colors = ButtonDefaults.buttonColors(containerColor = c.accent, contentColor = Color.White),
                modifier = Modifier.weight(1.6f),
            ) {
                Text(if (isReviewing) "Reviewing $progress%" else "Analyze Full Game", fontWeight = FontWeight.ExtraBold)
            }
        }

        if (moveGrades.isNotEmpty()) {
            Column(
                modifier = Modifier.fillMaxWidth().clip(MaterialTheme.shapes.medium).background(c.panel).padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Text("Summary Breakdown", color = c.text, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodyMedium)
                MoveQuality.entries.forEach { q ->
                    val count = moveGrades.count { it.quality == q }
                    if (count > 0) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            QualityBadge(q)
                            Text("$count", color = c.text, fontFamily = FontFamily.Monospace, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }

        Spacer(Modifier.height(4.dp))
        Text(statusText, color = c.text3, style = MaterialTheme.typography.bodySmall)
    }
}
