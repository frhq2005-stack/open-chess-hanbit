package app.hanbit.chess.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.hanbit.chess.core.AssetRepository
import app.hanbit.chess.core.BoardArrow
import app.hanbit.chess.core.DualConsensus
import app.hanbit.chess.core.EngineKind
import app.hanbit.chess.core.EngineMode
import app.hanbit.chess.core.EngineService
import app.hanbit.chess.core.HanbitNative
import app.hanbit.chess.core.HanbitPreferences
import app.hanbit.chess.core.OpeningInfo
import app.hanbit.chess.core.PieceCache
import app.hanbit.chess.core.PvLine
import app.hanbit.chess.core.START_FEN
import app.hanbit.chess.core.Score
import app.hanbit.chess.core.SoundEvent
import app.hanbit.chess.core.SoundManager
import app.hanbit.chess.ui.components.BoardCanvas
import app.hanbit.chess.ui.components.EvalStrip
import app.hanbit.chess.ui.components.MoveStrip
import app.hanbit.chess.ui.theme.LocalHanbitColors
import kotlinx.coroutines.launch

@Composable
fun AnalysisScreen(
    engineService: EngineService,
    prefs: HanbitPreferences,
    pieceCache: PieceCache,
    soundManager: SoundManager,
    assetsRepo: AssetRepository,
) {
    val c = LocalHanbitColors.current
    val prefState by prefs.state.collectAsState()
    val scope = rememberCoroutineScope()

    var fen by remember { mutableStateOf(START_FEN) }
    var flipped by remember { mutableStateOf(false) }
    var selectedSq by remember { mutableStateOf<String?>(null) }
    var lastMove by remember { mutableStateOf<Pair<String, String>?>(null) }
    var lines by remember { mutableStateOf<List<PvLine>>(emptyList()) }
    var consensus by remember { mutableStateOf<DualConsensus?>(null) }
    var opening by remember { mutableStateOf<OpeningInfo?>(null) }
    var isRunning by remember { mutableStateOf(false) }
    var currentPly by remember { mutableIntStateOf(0) }

    val historyFens = remember { mutableStateListOf(START_FEN) }
    val historySans = remember { mutableStateListOf<String>() }

    LaunchedEffect(fen) {
        opening = assetsRepo.lookupOpeningByFen(fen)
    }

    val posInfo = remember(fen) { HanbitNative.legalMoves(fen) }
    val legalTargets = remember(selectedSq, posInfo) {
        if (selectedSq == null || posInfo == null) emptySet()
        else posInfo.moves.filter { it.from == selectedSq }.map { it.to }.toSet()
    }

    val topScore = consensus?.let { Score(cp = it.consensusCp) } ?: lines.firstOrNull()?.score
    val arrows = remember(lines, consensus) {
        val list = mutableListOf<BoardArrow>()
        consensus?.stockfishLine?.pv?.firstOrNull()?.takeIf { it.length >= 4 }?.let {
            list.add(BoardArrow(it.take(2), it.drop(2).take(2), 0xCC81B64C))
        }
        consensus?.recklessLine?.pv?.firstOrNull()?.takeIf { it.length >= 4 }?.let {
            list.add(BoardArrow(it.take(2), it.drop(2).take(2), 0xCC1BADA6))
        }
        if (list.isEmpty()) {
            lines.firstOrNull()?.pv?.firstOrNull()?.takeIf { it.length >= 4 }?.let {
                list.add(BoardArrow(it.take(2), it.drop(2).take(2), 0xCC81B64C))
            }
        }
        list
    }

    fun tryMove(from: String, to: String) {
        val mv = posInfo?.moves?.firstOrNull { it.from == from && it.to == to }?.uci ?: "$from$to"
        HanbitNative.playUci(fen, mv)?.let { (next, san) ->
            engineService.stopAll()
            fen = next
            selectedSq = null
            lastMove = from to to
            if (currentPly < historyFens.lastIndex) {
                while (historyFens.lastIndex > currentPly) historyFens.removeAt(historyFens.lastIndex)
                while (historySans.size > currentPly) historySans.removeAt(historySans.lastIndex)
            }
            historyFens.add(next)
            historySans.add(san)
            currentPly = historySans.size
            lines = emptyList()
            consensus = null
            soundManager.play(if (san.contains("x")) SoundEvent.CAPTURE else SoundEvent.MOVE, prefState.soundPack, prefState.soundsEnabled)
        }
    }

    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(9.dp),
    ) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text("Analysis", color = c.text, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)
            opening?.let {
                Text("${it.eco} · ${it.name}", color = c.accent, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
            }
        }

        // Engine switcher: Auto / Stockfish / Reckless / Dual Consensus / Fairy
        Row(
            modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            EngineMode.entries.forEach { mode ->
                val selected = prefState.engineMode == mode
                Box(
                    modifier = Modifier
                        .clip(MaterialTheme.shapes.medium)
                        .background(if (selected) c.accent else c.panel)
                        .clickable { prefs.update { it.copy(engineMode = mode) } }
                        .padding(horizontal = 12.dp, vertical = 7.dp),
                ) {
                    Text(
                        mode.label,
                        color = if (selected) Color.White else c.text2,
                        fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                        style = MaterialTheme.typography.bodySmall,
                    )
                }
            }
        }

        EvalStrip(score = topScore)

        BoardCanvas(
            fen = fen,
            pieceCache = pieceCache,
            pieceSet = prefState.pieceSet,
            showCoords = prefState.showCoords,
            flipped = flipped,
            selectedSquare = selectedSq,
            legalTargets = legalTargets,
            lastMove = lastMove,
            arrows = arrows,
            onSquareTap = { sq ->
                val sel = selectedSq
                if (sel == null) selectedSq = sq
                else if (sel == sq) selectedSq = null
                else tryMove(sel, sq)
            },
            onDragMove = { f, t -> tryMove(f, t) },
        )

        MoveStrip(
            movesSan = historySans,
            currentPly = currentPly,
            onSelectPly = { ply ->
                if (ply in historyFens.indices) {
                    currentPly = ply
                    fen = historyFens[ply]
                }
            },
        )

        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(onClick = { flipped = !flipped }, modifier = Modifier.weight(0.7f)) {
                Text("Flip", color = c.text, style = MaterialTheme.typography.bodySmall)
            }
            OutlinedButton(
                onClick = {
                    engineService.stopAll()
                    fen = START_FEN
                    historyFens.clear(); historyFens.add(START_FEN)
                    historySans.clear()
                    currentPly = 0
                    lastMove = null
                    lines = emptyList()
                    consensus = null
                },
                modifier = Modifier.weight(0.7f),
            ) { Text("Reset", color = c.text, style = MaterialTheme.typography.bodySmall) }
            Button(
                onClick = {
                    isRunning = true
                    consensus = null
                    lines = emptyList()
                    scope.launch {
                        try {
                            if (prefState.engineMode == EngineMode.DUAL) {
                                consensus = engineService.analyzeDualConsensus(fen, depth = 16)
                            } else {
                                val engine = engineService.activeEnginesFor(fen).firstOrNull() ?: EngineKind.STOCKFISH
                                val map = mutableMapOf<Int, PvLine>()
                                engineService.analyzeStream(engine, fen, depth = 18, multipv = 3).collect { line ->
                                    map[line.multipv] = line
                                    lines = map.values.sortedBy { it.multipv }
                                }
                            }
                        } finally {
                            isRunning = false
                        }
                    }
                },
                colors = ButtonDefaults.buttonColors(containerColor = c.accent, contentColor = Color.White),
                modifier = Modifier.weight(1.4f),
            ) {
                Text(if (isRunning) "Analyzing..." else "Analyze (${prefState.engineMode.label})", fontWeight = FontWeight.ExtraBold, style = MaterialTheme.typography.bodySmall)
            }
        }

        consensus?.let { dc ->
            Column(
                modifier = Modifier.fillMaxWidth().clip(MaterialTheme.shapes.medium).background(c.panel).padding(13.dp),
                verticalArrangement = Arrangement.spacedBy(5.dp),
            ) {
                Text(
                    "Dual Consensus: ${dc.consensusText}",
                    color = c.text,
                    fontWeight = FontWeight.Bold,
                    style = MaterialTheme.typography.titleSmall,
                    fontFamily = FontFamily.Monospace,
                )
                Text(
                    when {
                        dc.movesAgree -> "Agreement: Stockfish & Reckless pick the same move!"
                        dc.criticalDisagreement -> "Critical disagreement (Δ ${"%.1f".format(dc.winDelta)}% win) — sharp position!"
                        else -> "Slight split (Δ ${"%.1f".format(dc.winDelta)}% win)"
                    },
                    color = if (dc.criticalDisagreement) c.warn else c.winText,
                    style = MaterialTheme.typography.bodySmall,
                )
                dc.stockfishLine?.let { Text("Stockfish: ${it.score.display()} · ${it.pv.take(5).joinToString(" ")}", color = c.text2, fontFamily = FontFamily.Monospace, style = MaterialTheme.typography.bodySmall) }
                dc.recklessLine?.let { Text("Reckless:  ${it.score.display()} · ${it.pv.take(5).joinToString(" ")}", color = c.text2, fontFamily = FontFamily.Monospace, style = MaterialTheme.typography.bodySmall) }
            }
        }

        if (lines.isNotEmpty()) {
            Column(
                modifier = Modifier.fillMaxWidth().clip(MaterialTheme.shapes.medium).background(c.panel).padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                lines.forEach { pv ->
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(pv.score.display(), color = c.accent, fontFamily = FontFamily.Monospace, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodySmall)
                        Text("d${pv.depth}", color = c.text3, fontFamily = FontFamily.Monospace, style = MaterialTheme.typography.bodySmall)
                        Text(pv.pv.take(6).joinToString(" "), color = c.text, fontFamily = FontFamily.Monospace, style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        } else if (!isRunning && consensus == null) {
            Text(
                "Green arrow = Stockfish 19 · Teal arrow = Reckless NNUE. Play moves directly on the board to explore lines.",
                color = c.text3,
                style = MaterialTheme.typography.bodySmall,
            )
        }
    }
}
