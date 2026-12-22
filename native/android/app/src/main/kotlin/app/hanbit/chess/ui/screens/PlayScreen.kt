package app.hanbit.chess.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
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
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.hanbit.chess.core.BoardArrow
import app.hanbit.chess.core.BotPersona
import app.hanbit.chess.core.EngineKind
import app.hanbit.chess.core.EngineService
import app.hanbit.chess.core.GameDatabase
import app.hanbit.chess.core.HANBIT_BOTS
import app.hanbit.chess.core.HanbitAppState
import app.hanbit.chess.core.HanbitHaptics
import app.hanbit.chess.core.HanbitNative
import app.hanbit.chess.core.HanbitPreferences
import app.hanbit.chess.core.PieceCache
import app.hanbit.chess.core.ReviewTargetGame
import app.hanbit.chess.core.START_FEN
import app.hanbit.chess.core.SavedGameRecord
import app.hanbit.chess.core.Score
import app.hanbit.chess.core.SoundEvent
import app.hanbit.chess.core.SoundManager
import app.hanbit.chess.core.VariantSpec
import app.hanbit.chess.ui.components.BoardCanvas
import app.hanbit.chess.ui.components.EvalStrip
import app.hanbit.chess.ui.components.MoveStrip
import app.hanbit.chess.ui.components.PlayerBar
import app.hanbit.chess.ui.theme.LocalHanbitColors
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.lastOrNull
import kotlinx.coroutines.launch

private data class TimePreset(val label: String, val baseMs: Long, val incMs: Long)

private val TIME_PRESETS = listOf(
    TimePreset("1+0", 60_000L, 0L),
    TimePreset("3+2", 180_000L, 2_000L),
    TimePreset("5+3", 300_000L, 3_000L),
    TimePreset("10+0", 600_000L, 0L),
    TimePreset("∞", 0L, 0L),
)

@Composable
fun PlayScreen(
    engineService: EngineService,
    prefs: HanbitPreferences,
    pieceCache: PieceCache,
    soundManager: SoundManager,
    database: GameDatabase,
    appState: HanbitAppState,
    variant: VariantSpec? = null,
    onClearVariant: () -> Unit = {},
    onOpenReview: () -> Unit = {},
) {
    val c = LocalHanbitColors.current
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    val prefState by prefs.state.collectAsState()

    val startFen = variant?.startFen ?: START_FEN
    var fen by remember(startFen) { mutableStateOf(startFen) }
    var flipped by remember { mutableStateOf(false) }
    var twoPlayer by remember { mutableStateOf(false) }
    var selectedSquare by remember { mutableStateOf<String?>(null) }
    var pendingPromotion by remember { mutableStateOf<Pair<String, String>?>(null) }
    var lastMove by remember(startFen) { mutableStateOf<Pair<String, String>?>(null) }
    var activeBot by remember { mutableStateOf<BotPersona>(HANBIT_BOTS.first { it.id == "reckless-max" }) }
    var timePreset by remember { mutableStateOf(TIME_PRESETS[3]) }
    var whiteMs by remember(startFen, timePreset) { mutableLongStateOf(timePreset.baseMs) }
    var blackMs by remember(startFen, timePreset) { mutableLongStateOf(timePreset.baseMs) }
    var liveScore by remember { mutableStateOf<Score?>(Score(cp = 20)) }
    var bestArrow by remember { mutableStateOf<BoardArrow?>(null) }
    var statusText by remember(startFen) { mutableStateOf("Your move (White)") }
    var gameResult by remember(startFen) { mutableStateOf<String?>(null) }
    var currentPly by remember(startFen) { mutableIntStateOf(0) }
    var savedGameId by remember(startFen) { mutableStateOf<Long?>(null) }
    var gameEpoch by remember(startFen) { mutableIntStateOf(0) }

    val historyFens = remember(startFen) { mutableStateListOf(startFen) }
    val historySans = remember(startFen) { mutableStateListOf<String>() }
    val historyUcis = remember(startFen) { mutableStateListOf<String>() }

    val posInfo = remember(fen) { HanbitNative.legalMoves(fen) }
    val legalTargets = remember(selectedSquare, posInfo) {
        if (selectedSquare == null || posInfo == null) emptySet()
        else posInfo.moves.filter { it.from == selectedSquare }.map { it.to }.toSet()
    }

    // Real ticking chess clock (only once first move is made and game is active)
    LaunchedEffect(fen, gameResult, timePreset, historySans.size) {
        if (timePreset.baseMs <= 0L || gameResult != null || historySans.isEmpty()) return@LaunchedEffect
        val whiteToMove = posInfo?.turn != 'b'
        while (gameResult == null) {
            delay(100L)
            if (whiteToMove) {
                whiteMs = (whiteMs - 100L).coerceAtLeast(0L)
                if (whiteMs == 0L) {
                    gameResult = "0-1"
                    statusText = "Time out — Black wins"
                    soundManager.play(SoundEvent.LOSE, prefState.soundPack, prefState.soundsEnabled)
                    break
                }
            } else {
                blackMs = (blackMs - 100L).coerceAtLeast(0L)
                if (blackMs == 0L) {
                    gameResult = "1-0"
                    statusText = "Time out — White wins"
                    soundManager.play(SoundEvent.WIN, prefState.soundPack, prefState.soundsEnabled)
                    break
                }
            }
        }
    }

    fun persistAndPrepareReview(result: String) {
        val pgnMoves = buildString {
            historySans.forEachIndexed { i, san ->
                if (i % 2 == 0) append("${i / 2 + 1}. ")
                append("$san ")
            }
            append(result)
        }
        val whiteName = "You"
        val blackName = if (twoPlayer) "Player 2" else (variant?.let { "Fairy-Stockfish" } ?: activeBot.name)
        val pgn = "[Event \"Hanbit Chess\"]\n[White \"$whiteName\"]\n[Black \"$blackName\"]\n[Result \"$result\"]\n\n$pgnMoves\n"
        val id = database.saveGame(
            SavedGameRecord(
                white = whiteName,
                black = blackName,
                result = result,
                pgn = pgn,
                startFen = startFen,
                movesUci = historyUcis.joinToString(" "),
                movesSan = historySans.joinToString(" "),
                variant = variant?.id.orEmpty(),
                engineUsed = activeBot.preferredEngine?.id ?: "stockfish",
                whiteAccuracy = null,
                blackAccuracy = null,
                timestampMs = System.currentTimeMillis(),
            )
        )
        savedGameId = id
        if (!twoPlayer && variant == null) {
            val score = when (result) {
                "1-0" -> 1.0
                "1/2-1/2" -> 0.5
                else -> 0.0
            }
            val cur = appState.leagueRating.value.toDouble()
            val expected = 1.0 / (1.0 + Math.pow(10.0, (activeBot.elo - cur) / 400.0))
            val nextElo = (cur + 24.0 * (score - expected)).toInt().coerceIn(100, 3200)
            appState.updateLeagueRating(nextElo)
        }
        appState.refreshGames()
        appState.setReviewTarget(
            ReviewTargetGame(
                gameId = id,
                white = whiteName,
                black = blackName,
                result = result,
                startFen = startFen,
                fens = historyFens.toList(),
                sans = historySans.toList(),
                ucis = historyUcis.toList(),
            )
        )
    }

    fun playMoveSoundAndHaptics(san: String, isCastle: Boolean) {
        when {
            san.contains("#") -> {
                soundManager.play(SoundEvent.END, prefState.soundPack, prefState.soundsEnabled)
                HanbitHaptics.check(ctx, prefState.hapticsEnabled)
            }
            san.contains("+") -> {
                soundManager.play(SoundEvent.CHECK, prefState.soundPack, prefState.soundsEnabled)
                HanbitHaptics.check(ctx, prefState.hapticsEnabled)
            }
            san.contains("=") -> {
                soundManager.play(SoundEvent.PROMOTE, prefState.soundPack, prefState.soundsEnabled)
                HanbitHaptics.capture(ctx, prefState.hapticsEnabled)
            }
            isCastle -> {
                soundManager.play(SoundEvent.CASTLE, prefState.soundPack, prefState.soundsEnabled)
                HanbitHaptics.move(ctx, prefState.hapticsEnabled)
            }
            san.contains("x") -> {
                soundManager.play(SoundEvent.CAPTURE, prefState.soundPack, prefState.soundsEnabled)
                HanbitHaptics.capture(ctx, prefState.hapticsEnabled)
            }
            else -> {
                soundManager.play(SoundEvent.MOVE, prefState.soundPack, prefState.soundsEnabled)
                HanbitHaptics.move(ctx, prefState.hapticsEnabled)
            }
        }
    }

    fun commitMove(from: String, to: String, promo: String? = null) {
        if (gameResult != null) return
        val matching = posInfo?.moves?.filter { it.from == from && it.to == to }.orEmpty()
        if (matching.size > 1 && promo == null && !prefState.autoQueen) {
            pendingPromotion = from to to
            return
        }
        val moveObj = if (promo != null) {
            matching.firstOrNull { it.promotion == promo }
        } else {
            matching.firstOrNull { it.promotion == "q" } ?: matching.firstOrNull()
        }
        val uciCandidate = moveObj?.uci ?: "$from$to${promo.orEmpty()}"
        val res = HanbitNative.playUci(fen, uciCandidate)
        if (res != null) {
            val (nextFen, san) = res
            val movedWhite = posInfo?.turn != 'b'
            if (timePreset.incMs > 0L) {
                if (movedWhite) whiteMs += timePreset.incMs else blackMs += timePreset.incMs
            }
            fen = nextFen
            lastMove = from to to
            selectedSquare = null
            historyFens.add(nextFen)
            historySans.add(san)
            historyUcis.add(uciCandidate)
            currentPly = historySans.size
            playMoveSoundAndHaptics(san, moveObj?.isCastling == true)
            statusText = "Played $san"

            val afterInfo = HanbitNative.legalMoves(nextFen)
            if (afterInfo?.checkmate == true) {
                val winner = if (movedWhite) "1-0" else "0-1"
                gameResult = winner
                statusText = if (movedWhite) "Checkmate — You win!" else "Checkmate — Black wins"
                persistAndPrepareReview(winner)
                return
            } else if (afterInfo?.stalemate == true || afterInfo?.insufficient == true) {
                gameResult = "1/2-1/2"
                statusText = "Draw"
                soundManager.play(SoundEvent.DRAW, prefState.soundPack, prefState.soundsEnabled)
                persistAndPrepareReview("1/2-1/2")
                return
            }

            // Bot reply if single-player
            if (!twoPlayer) {
                val engineKind = variant?.let { EngineKind.FAIRY }
                    ?: activeBot.preferredEngine
                    ?: engineService.activeEnginesFor(nextFen).firstOrNull()
                if (engineKind != null && engineService.isAvailable(engineKind)) {
                    val reqEpoch = gameEpoch
                    statusText = "${activeBot.name} thinking (${engineKind.displayName})..."
                    scope.launch {
                        val line = engineService.analyzeStream(
                            kind = engineKind,
                            fen = nextFen,
                            depth = if (activeBot.elo >= 3000) 14 else 10,
                            multipv = 1,
                            eloLimit = if (engineKind == EngineKind.STOCKFISH && activeBot.elo < 3200) activeBot.elo else null,
                            variant = variant?.engineName,
                        ).lastOrNull()
                        if (reqEpoch != gameEpoch || gameResult != null) return@launch
                        val replyUci = line?.pv?.firstOrNull()
                        if (line != null) liveScore = line.score
                        if (replyUci != null) {
                            bestArrow = BoardArrow(replyUci.take(2), replyUci.drop(2).take(2))
                            HanbitNative.playUci(fen, replyUci)?.let { (afterBot, botSan) ->
                                fen = afterBot
                                lastMove = replyUci.take(2) to replyUci.drop(2).take(2)
                                historyFens.add(afterBot)
                                historySans.add(botSan)
                                historyUcis.add(replyUci)
                                currentPly = historySans.size
                                playMoveSoundAndHaptics(botSan, botSan.startsWith("O-O"))
                                statusText = "${activeBot.name} played $botSan"
                                val endCheck = HanbitNative.legalMoves(afterBot)
                                if (endCheck?.checkmate == true) {
                                    gameResult = "0-1"
                                    statusText = "Checkmate — ${activeBot.name} wins"
                                    persistAndPrepareReview("0-1")
                                }
                            }
                        }
                    }
                }
            }
        } else if (!HanbitNative.isLoaded) {
            selectedSquare = null
            lastMove = from to to
            statusText = "Install CI ARM64 build to link Rust legality & engines"
        }
    }

    fun resetGame() {
        gameEpoch++
        engineService.stopAll()
        fen = startFen
        historyFens.clear()
        historyFens.add(startFen)
        historySans.clear()
        historyUcis.clear()
        currentPly = 0
        lastMove = null
        bestArrow = null
        gameResult = null
        savedGameId = null
        whiteMs = timePreset.baseMs
        blackMs = timePreset.baseMs
        statusText = "New game started"
        soundManager.play(SoundEvent.START, prefState.soundPack, prefState.soundsEnabled)
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 12.dp, vertical = 8.dp),
        verticalArrangement = Arrangement.spacedBy(7.dp),
    ) {
        if (variant != null) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text("Variant: ${variant.name} (${variant.files}×${variant.ranks})", color = c.accent, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodyMedium)
                Text("Standard", color = c.text3, style = MaterialTheme.typography.bodySmall, modifier = Modifier.clickable { onClearVariant() })
            }
        } else {
            Row(
                modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Box(
                    modifier = Modifier
                        .clip(MaterialTheme.shapes.medium)
                        .background(if (twoPlayer) c.accent else c.panel)
                        .clickable { twoPlayer = !twoPlayer }
                        .padding(horizontal = 10.dp, vertical = 6.dp),
                ) {
                    Text(
                        "2-Player",
                        color = if (twoPlayer) Color.White else c.text2,
                        style = MaterialTheme.typography.bodySmall,
                        fontWeight = FontWeight.Bold,
                    )
                }
                HANBIT_BOTS.forEach { bot ->
                    val active = !twoPlayer && bot.id == activeBot.id
                    Box(
                        modifier = Modifier
                            .clip(MaterialTheme.shapes.medium)
                            .background(if (active) c.accent else c.panel)
                            .clickable {
                                twoPlayer = false
                                activeBot = bot
                            }
                            .padding(horizontal = 10.dp, vertical = 6.dp),
                    ) {
                        Text(
                            "${bot.name} (${bot.elo})",
                            color = if (active) Color.White else c.text2,
                            style = MaterialTheme.typography.bodySmall,
                            fontWeight = if (active) FontWeight.Bold else FontWeight.Medium,
                        )
                    }
                }
            }
        }

        // Time controls
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            TIME_PRESETS.forEach { tp ->
                val on = tp == timePreset
                Text(
                    tp.label,
                    color = if (on) Color.White else c.text3,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier
                        .clip(MaterialTheme.shapes.medium)
                        .background(if (on) c.accent else c.panel2)
                        .clickable {
                            timePreset = tp
                            whiteMs = tp.baseMs
                            blackMs = tp.baseMs
                        }
                        .padding(horizontal = 9.dp, vertical = 4.dp),
                )
            }
        }

        PlayerBar(
            name = if (twoPlayer) "Player 2 (Black)" else (variant?.let { "Fairy-Stockfish" } ?: activeBot.name),
            subtitle = if (twoPlayer) "Pass & play" else (variant?.name ?: "${activeBot.elo} · ${activeBot.tagline}"),
            avatarLetter = (if (twoPlayer) "P2" else (variant?.name ?: activeBot.name)).take(1),
            avatarColor = if (activeBot.preferredEngine == EngineKind.RECKLESS) Color(0xFF1BADA6) else Color(0xFF5C8BB0),
            clockText = if (timePreset.baseMs > 0L) formatClock(blackMs) else null,
            isClockActive = posInfo?.turn == 'b' && gameResult == null,
        )

        EvalStrip(score = liveScore)

        BoardCanvas(
            fen = fen,
            pieceCache = pieceCache,
            pieceSet = prefState.pieceSet,
            showCoords = prefState.showCoords,
            files = variant?.files ?: 8,
            ranks = variant?.ranks ?: 8,
            flipped = flipped,
            selectedSquare = selectedSquare,
            legalTargets = legalTargets,
            lastMove = lastMove,
            arrows = listOfNotNull(bestArrow),
            onSquareTap = { sq ->
                val sel = selectedSquare
                if (sel == null) selectedSquare = sq
                else if (sel == sq) selectedSquare = null
                else commitMove(sel, sq)
            },
            onDragMove = { from, to -> commitMove(from, to) },
        )

        PlayerBar(
            name = "You (White)",
            subtitle = statusText,
            avatarLetter = "Y",
            avatarColor = c.accent,
            clockText = if (timePreset.baseMs > 0L) formatClock(whiteMs) else null,
            isClockActive = posInfo?.turn != 'b' && gameResult == null,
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

        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            OutlinedButton(onClick = { flipped = !flipped }, modifier = Modifier.weight(1f)) {
                Text("Flip", color = c.text, style = MaterialTheme.typography.bodySmall)
            }
            OutlinedButton(
                onClick = {
                    if (historyFens.size > 1 && gameResult == null) {
                        gameEpoch++
                        engineService.stopAll()
                        val drop = if (!twoPlayer && historyFens.size > 2) 2 else 1
                        repeat(drop) {
                            historyFens.removeAt(historyFens.lastIndex)
                            historySans.removeAt(historySans.lastIndex)
                            historyUcis.removeAt(historyUcis.lastIndex)
                        }
                        fen = historyFens.last()
                        currentPly = historySans.size
                        lastMove = null
                        statusText = "Took back move"
                    }
                },
                modifier = Modifier.weight(1f),
            ) {
                Text("Undo", color = c.text, style = MaterialTheme.typography.bodySmall)
            }
            OutlinedButton(
                onClick = {
                    if (gameResult == null && historySans.isNotEmpty()) {
                        gameResult = "0-1"
                        statusText = "You resigned"
                        soundManager.play(SoundEvent.LOSE, prefState.soundPack, prefState.soundsEnabled)
                        persistAndPrepareReview("0-1")
                    } else {
                        resetGame()
                    }
                },
                modifier = Modifier.weight(1f),
            ) {
                Text(if (gameResult == null) "Resign" else "New", color = c.text, style = MaterialTheme.typography.bodySmall)
            }
            Button(
                onClick = {
                    if (savedGameId == null && historySans.isNotEmpty()) {
                        persistAndPrepareReview(gameResult ?: "*")
                    }
                    onOpenReview()
                },
                colors = ButtonDefaults.buttonColors(containerColor = c.accent, contentColor = Color.White),
                modifier = Modifier.weight(1f),
            ) {
                Text("Review", fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodySmall)
            }
        }
        Spacer(Modifier.height(6.dp))
    }

    pendingPromotion?.let { (from, to) ->
        AlertDialog(
            onDismissRequest = { pendingPromotion = null },
            containerColor = c.panel,
            title = { Text("Promote pawn to", color = c.text, fontWeight = FontWeight.Bold) },
            text = {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                    listOf("q" to "Queen", "r" to "Rook", "b" to "Bishop", "n" to "Knight").forEach { (code, label) ->
                        TextButton(onClick = {
                            pendingPromotion = null
                            commitMove(from, to, code)
                        }) {
                            Text(label, color = c.accent, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            },
            confirmButton = {},
        )
    }

    gameResult?.let { res ->
        AlertDialog(
            onDismissRequest = { gameResult = null },
            containerColor = c.panel,
            title = { Text("Game Over ($res)", color = c.text, fontWeight = FontWeight.ExtraBold) },
            text = { Text(statusText, color = c.text2) },
            confirmButton = {
                Button(
                    onClick = {
                        if (savedGameId == null) persistAndPrepareReview(res)
                        gameResult = null
                        onOpenReview()
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = c.accent, contentColor = Color.White),
                ) { Text("Review Game", fontWeight = FontWeight.Bold) }
            },
            dismissButton = {
                TextButton(onClick = { resetGame() }) {
                    Text("Rematch", color = c.text)
                }
            },
        )
    }
}

private fun formatClock(ms: Long): String {
    val totalSec = (ms / 1000L).coerceAtLeast(0L)
    val min = totalSec / 60L
    val sec = totalSec % 60L
    return "%d:%02d".format(min, sec)
}
