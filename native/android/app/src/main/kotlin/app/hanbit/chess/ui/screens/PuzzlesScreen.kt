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
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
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
import app.hanbit.chess.core.HanbitAppState
import app.hanbit.chess.core.HanbitNative
import app.hanbit.chess.core.HanbitPreferences
import app.hanbit.chess.core.PUZZLE_THEMES
import app.hanbit.chess.core.PieceCache
import app.hanbit.chess.core.PuzzleItem
import app.hanbit.chess.core.SoundEvent
import app.hanbit.chess.core.SoundManager
import app.hanbit.chess.ui.components.BoardCanvas
import app.hanbit.chess.ui.theme.LocalHanbitColors
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * Real offline trainer backed by all 104,000 rated CC0 Lichess puzzles (400..2900):
 * - Rated mode (adjusts your persistent puzzle Elo)
 * - Puzzle Sprint mode (3-strike streak challenge, saves best score)
 * - Theme filters (Mate in 1/2, Fork, Pin, Skewer, Discovered, Sacrifice, Endgame...)
 * - Opponent auto-reply, Hint arrow, SoundPool correct/wrong feedback
 */
@Composable
fun PuzzlesScreen(
    assetsRepo: AssetRepository,
    prefs: HanbitPreferences,
    pieceCache: PieceCache,
    soundManager: SoundManager,
    appState: HanbitAppState,
) {
    val c = LocalHanbitColors.current
    val scope = rememberCoroutineScope()
    val prefState by prefs.state.collectAsState()
    val rating by appState.puzzleRating.collectAsState()
    val sprintBest by appState.sprintBest.collectAsState()

    var selectedTheme by remember { mutableStateOf("all") }
    var sprintMode by remember { mutableStateOf(false) }
    var sprintScore by remember { mutableIntStateOf(0) }
    var sprintStrikes by remember { mutableIntStateOf(0) }

    var puzzle by remember { mutableStateOf<PuzzleItem?>(null) }
    var fen by remember { mutableStateOf("") }
    var moveIdx by remember { mutableIntStateOf(0) }
    var selectedSq by remember { mutableStateOf<String?>(null) }
    var lastMove by remember { mutableStateOf<Pair<String, String>?>(null) }
    var hintArrow by remember { mutableStateOf<BoardArrow?>(null) }
    var flipped by remember { mutableStateOf(false) }
    var status by remember { mutableStateOf("Loading puzzle...") }
    var solved by remember { mutableStateOf(false) }

    suspend fun loadNext() {
        hintArrow = null
        selectedSq = null
        solved = false
        val target = if (sprintMode) (800 + sprintScore * 120).coerceAtMost(2400) else rating
        val p = assetsRepo.nextPuzzle(target, selectedTheme, puzzle?.id) ?: return
        puzzle = p
        moveIdx = 0
        val setupMove = p.moves.firstOrNull()
        val afterSetup = if (setupMove != null) HanbitNative.playUci(p.fen, setupMove)?.first else null
        fen = afterSetup ?: p.fen
        lastMove = setupMove?.takeIf { it.length >= 4 }?.let { it.take(2) to it.drop(2).take(2) }
        moveIdx = if (afterSetup != null) 1 else 0
        flipped = fen.split(' ').getOrNull(1) == "b"
        status = if (flipped) "Find the best move for Black" else "Find the best move for White"
    }

    LaunchedEffect(selectedTheme, sprintMode) {
        if (sprintMode) {
            sprintScore = 0
            sprintStrikes = 0
        }
        loadNext()
    }

    fun submitMove(from: String, to: String) {
        val p = puzzle ?: return
        if (solved) return
        val expected = p.moves.getOrNull(moveIdx) ?: return
        val attempted = "$from$to"
        if (attempted == expected.take(4)) {
            val next = HanbitNative.playUci(fen, expected)?.first
            if (next != null) fen = next
            lastMove = from to to
            hintArrow = null
            selectedSq = null
            moveIdx++
            soundManager.play(SoundEvent.CORRECT, prefState.soundPack, prefState.soundsEnabled)

            if (moveIdx >= p.moves.size) {
                solved = true
                status = "Solved! (+${((p.rating - rating) / 20).coerceIn(8, 28)} Elo)"
                if (sprintMode) {
                    sprintScore++
                    appState.updateSprintBest(sprintScore)
                } else {
                    val gain = ((p.rating - rating) / 20).coerceIn(8, 28)
                    appState.updatePuzzleRating(rating + gain)
                }
            } else {
                // Auto-play opponent's scripted reply
                val oppUci = p.moves[moveIdx]
                status = "Good move! Keep going..."
                scope.launch {
                    delay(350L)
                    HanbitNative.playUci(fen, oppUci)?.let { (afterOpp, _) ->
                        fen = afterOpp
                        lastMove = oppUci.take(2) to oppUci.drop(2).take(2)
                        moveIdx++
                    }
                }
            }
        } else {
            selectedSq = null
            soundManager.play(SoundEvent.WRONG, prefState.soundPack, prefState.soundsEnabled)
            status = "Not the best move — try again!"
            if (sprintMode) {
                sprintStrikes++
                if (sprintStrikes >= 3) {
                    status = "Sprint over! Score: $sprintScore (Best: $sprintBest)"
                    solved = true
                }
            } else {
                appState.updatePuzzleRating(rating - 10)
            }
        }
    }

    val posInfo = remember(fen) { if (fen.isNotEmpty()) HanbitNative.legalMoves(fen) else null }
    val legalTargets = remember(selectedSq, posInfo) {
        if (selectedSq == null || posInfo == null) emptySet()
        else posInfo.moves.filter { it.from == selectedSq }.map { it.to }.toSet()
    }

    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text("Puzzles", color = c.text, fontSize = 24.sp, fontWeight = FontWeight.ExtraBold)
            Text(
                if (sprintMode) "Score $sprintScore · ${"✗".repeat(sprintStrikes)}" else "Elo $rating",
                color = c.accent,
                fontFamily = FontFamily.Monospace,
                fontWeight = FontWeight.ExtraBold,
                fontSize = 18.sp,
            )
        }

        // Mode toggle
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf(false to "Rated", true to "Sprint (Best $sprintBest)").forEach { (isSprint, label) ->
                val on = sprintMode == isSprint
                Text(
                    label,
                    color = if (on) Color(0xFF141E0B) else c.text2,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier
                        .clip(RoundedCornerShape(8.dp))
                        .background(if (on) c.accent else c.panel)
                        .clickable { sprintMode = isSprint }
                        .padding(horizontal = 12.dp, vertical = 6.dp),
                )
            }
        }

        // Theme chips
        Row(
            modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            PUZZLE_THEMES.forEach { (id, label) ->
                val on = selectedTheme == id
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(8.dp))
                        .background(if (on) c.accent else c.panel)
                        .clickable { selectedTheme = id }
                        .padding(horizontal = 10.dp, vertical = 6.dp),
                ) {
                    Text(label, color = if (on) Color(0xFF141E0B) else c.text2, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }
            }
        }

        if (fen.isNotEmpty()) {
            BoardCanvas(
                fen = fen,
                pieceCache = pieceCache,
                pieceSet = prefState.pieceSet,
                showCoords = prefState.showCoords,
                flipped = flipped,
                selectedSquare = selectedSq,
                legalTargets = legalTargets,
                lastMove = lastMove,
                arrows = listOfNotNull(hintArrow),
                onSquareTap = { sq ->
                    val sel = selectedSq
                    if (sel == null) selectedSq = sq
                    else if (sel == sq) selectedSq = null
                    else submitMove(sel, sq)
                },
                onDragMove = { f, t -> submitMove(f, t) },
            )
        }

        Column(modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).background(c.panel).padding(12.dp)) {
            Text(status, color = c.text, fontWeight = FontWeight.Bold, fontSize = 14.sp)
            puzzle?.let {
                Text("Puzzle #${it.id} · Rating ${it.rating} · ${it.themes.take(3).joinToString(", ")}", color = c.text3, fontSize = 11.sp)
            }
        }

        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(
                onClick = {
                    val exp = puzzle?.moves?.getOrNull(moveIdx)
                    if (exp != null && exp.length >= 4) {
                        hintArrow = BoardArrow(exp.take(2), exp.drop(2).take(2), 0xCC1BADA6)
                        status = "Hint shown on the board"
                    }
                },
                modifier = Modifier.weight(1f),
            ) { Text("Hint", color = c.text) }

            Button(
                onClick = {
                    scope.launch {
                        if (sprintMode && sprintStrikes >= 3) {
                            sprintScore = 0
                            sprintStrikes = 0
                        }
                        loadNext()
                    }
                },
                colors = ButtonDefaults.buttonColors(containerColor = c.accent, contentColor = Color(0xFF141E0B)),
                modifier = Modifier.weight(1f),
            ) { Text("Next Puzzle", fontWeight = FontWeight.ExtraBold) }
        }
    }
}
