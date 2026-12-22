package app.hanbit.chess.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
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
import app.hanbit.chess.core.GameDatabase
import app.hanbit.chess.core.HANBIT_VARIANTS
import app.hanbit.chess.core.HanbitAppState
import app.hanbit.chess.core.HanbitNative
import app.hanbit.chess.core.HanbitPreferences
import app.hanbit.chess.core.LessonItem
import app.hanbit.chess.core.OpeningCatalogItem
import app.hanbit.chess.core.OpeningInfo
import app.hanbit.chess.core.PieceCache
import app.hanbit.chess.core.ReviewTargetGame
import app.hanbit.chess.core.SavedGameRecord
import app.hanbit.chess.core.SoundEvent
import app.hanbit.chess.core.SoundManager
import app.hanbit.chess.core.VariantSpec
import app.hanbit.chess.ui.components.BoardCanvas
import app.hanbit.chess.ui.theme.LocalHanbitColors
import org.json.JSONObject

@Composable
fun LearnScreen(
    assetsRepo: AssetRepository,
    prefs: HanbitPreferences,
    pieceCache: PieceCache,
    soundManager: SoundManager,
    appState: HanbitAppState,
) {
    val c = LocalHanbitColors.current
    val prefState by prefs.state.collectAsState()
    val completed by appState.completedLessons.collectAsState()
    var activeLesson by remember { mutableStateOf<LessonItem?>(null) }
    var stepIdx by remember { mutableIntStateOf(0) }
    var selectedSq by remember { mutableStateOf<String?>(null) }
    var feedback by remember { mutableStateOf("") }
    var hint by remember { mutableStateOf<BoardArrow?>(null) }

    val lesson = activeLesson
    if (lesson != null) {
        val step = lesson.steps[stepIdx.coerceIn(0, lesson.steps.lastIndex)]
        val posInfo = remember(step.fen) { HanbitNative.legalMoves(step.fen) }
        val legalTargets = remember(selectedSq, posInfo) {
            if (selectedSq == null || posInfo == null) emptySet()
            else posInfo.moves.filter { it.from == selectedSq }.map { it.to }.toSet()
        }

        fun attempt(from: String, to: String) {
            val uci = "$from$to"
            if (step.expectedUcis.any { it.startsWith(uci) } || step.alsoUcis.any { it.startsWith(uci) }) {
                soundManager.play(SoundEvent.CORRECT, prefState.soundPack, prefState.soundsEnabled)
                hint = null
                selectedSq = null
                if (stepIdx < lesson.steps.lastIndex) {
                    stepIdx++
                    feedback = "Correct! Next step →"
                } else {
                    appState.markLessonComplete(lesson.id)
                    feedback = "Lesson complete! ★"
                }
            } else {
                selectedSq = null
                soundManager.play(SoundEvent.WRONG, prefState.soundPack, prefState.soundsEnabled)
                feedback = "Not quite — try another move!"
            }
        }

        Column(modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text(lesson.title, color = c.text, fontWeight = FontWeight.ExtraBold, style = MaterialTheme.typography.bodyMedium)
                Text("← All", color = c.accent, fontWeight = FontWeight.Bold, modifier = Modifier.clickable { activeLesson = null })
            }
            Text("Step ${stepIdx + 1} / ${lesson.steps.size} · ${step.prompt}", color = c.text2, style = MaterialTheme.typography.bodyMedium)
            BoardCanvas(
                fen = step.fen,
                pieceCache = pieceCache,
                pieceSet = prefState.pieceSet,
                showCoords = prefState.showCoords,
                selectedSquare = selectedSq,
                legalTargets = legalTargets,
                arrows = listOfNotNull(hint),
                onSquareTap = { sq ->
                    val sel = selectedSq
                    if (sel == null) selectedSq = sq
                    else if (sel == sq) selectedSq = null
                    else attempt(sel, sq)
                },
                onDragMove = { f, t -> attempt(f, t) },
            )
            if (feedback.isNotBlank()) Text(feedback, color = c.accent, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodyMedium)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(
                    onClick = {
                        val exp = step.expectedUcis.firstOrNull()
                        if (exp != null && exp.length >= 4) hint = BoardArrow(exp.take(2), exp.drop(2).take(2), 0xCC1BADA6)
                    },
                    modifier = Modifier.weight(1f),
                ) { Text("Show Hint", color = c.text) }
                Button(
                    onClick = { activeLesson = null },
                    colors = ButtonDefaults.buttonColors(containerColor = c.accent, contentColor = Color.White),
                    modifier = Modifier.weight(1f),
                ) { Text("Done", fontWeight = FontWeight.Bold) }
            }
        }
        return
    }

    Column(modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text("Learn & Endgames", color = c.text, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)
        Text("${completed.size} / ${assetsRepo.lessons.size} completed offline", color = c.text3, style = MaterialTheme.typography.bodySmall)
        assetsRepo.lessons.forEach { item ->
            val isDone = item.id in completed
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(MaterialTheme.shapes.medium)
                    .background(c.panel)
                    .clickable {
                        activeLesson = item
                        stepIdx = 0
                        feedback = ""
                        hint = null
                        selectedSq = null
                    }
                    .padding(14.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(item.title, color = c.text, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall)
                    Text("${item.category} · ${item.intro}", color = c.text3, style = MaterialTheme.typography.bodySmall)
                }
                Text(if (isDone) "✓" else "Start →", color = if (isDone) c.winText else c.accent, fontWeight = FontWeight.ExtraBold, style = MaterialTheme.typography.bodySmall)
            }
        }
    }
}

@Composable
fun OpeningsScreen(assetsRepo: AssetRepository) {
    val c = LocalHanbitColors.current
    var query by remember { mutableStateOf("") }
    var catalog by remember { mutableStateOf<List<OpeningCatalogItem>>(emptyList()) }
    var results by remember { mutableStateOf<List<OpeningInfo>>(emptyList()) }

    LaunchedEffect(Unit) { catalog = assetsRepo.loadOpeningCatalog() }
    LaunchedEffect(query) { results = assetsRepo.searchOpenings(query, limit = 30) }

    Column(modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text("Openings", color = c.text, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)
        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            label = { Text("Search ECO or opening name (e.g. Sicilian, C50)") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
        )
        if (query.isBlank() && catalog.isNotEmpty()) {
            Text("Repertoire Packs (${catalog.size})", color = c.text2, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodyMedium)
            catalog.forEach { pack ->
                Column(modifier = Modifier.fillMaxWidth().clip(MaterialTheme.shapes.medium).background(c.panel).padding(12.dp)) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("${pack.eco} · ${pack.name}", color = c.text, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodyMedium)
                        Text("${pack.chapters} ch · ${pack.positions} pos", color = c.accent, style = MaterialTheme.typography.labelSmall, fontFamily = FontFamily.Monospace)
                    }
                    if (pack.summary.isNotBlank()) Text(pack.summary, color = c.text3, style = MaterialTheme.typography.bodySmall)
                }
            }
        } else {
            Text("Matching Lines (${results.size})", color = c.text2, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodyMedium)
            results.forEach { op ->
                Column(modifier = Modifier.fillMaxWidth().clip(MaterialTheme.shapes.medium).background(c.panel).padding(12.dp)) {
                    Text("${op.eco} · ${op.name}", color = c.text, fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodyMedium)
                    Text(op.movesSan, color = c.text3, fontFamily = FontFamily.Monospace, style = MaterialTheme.typography.labelSmall)
                }
            }
        }
    }
}

@Composable
fun VariantsScreen(onPickVariant: (VariantSpec) -> Unit) {
    val c = LocalHanbitColors.current
    Column(modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text("Variants (18)", color = c.text, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)
        Text("Automatically routed to native ARM64 Fairy-Stockfish with proper UCI stop.", color = c.text3, style = MaterialTheme.typography.bodySmall)
        HANBIT_VARIANTS.forEach { v ->
            Row(
                modifier = Modifier.fillMaxWidth().clip(MaterialTheme.shapes.medium).background(c.panel).clickable { onPickVariant(v) }.padding(14.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Column {
                    Text(v.name, color = c.text, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall)
                    Text("${v.family} · ${v.files}×${v.ranks}", color = c.text3, style = MaterialTheme.typography.bodySmall)
                }
                Text("Play →", color = c.accent, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodySmall)
            }
        }
    }
}

@Composable
fun GamesHistoryScreen(appState: HanbitAppState, onOpenReview: () -> Unit) {
    val c = LocalHanbitColors.current
    val games by appState.savedGames.collectAsState()
    Column(modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text("Saved Games (${games.size})", color = c.text, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)
        if (games.isEmpty()) {
            Text("Finish a game or import a PGN to see it saved offline in SQLite.", color = c.text3, style = MaterialTheme.typography.bodyMedium)
        }
        games.forEach { g ->
            Column(
                modifier = Modifier.fillMaxWidth().clip(MaterialTheme.shapes.medium).background(c.panel).clickable {
                    val fens = if (g.pgn.isNotBlank() && HanbitNative.isLoaded) {
                        runCatching {
                            val obj = JSONObject(HanbitNative.parsePgnJson(g.pgn))
                            if (obj.optBoolean("ok")) {
                                val arr = obj.getJSONArray("fens")
                                List(arr.length()) { arr.getString(it) }
                            } else listOf(g.startFen)
                        }.getOrDefault(listOf(g.startFen))
                    } else listOf(g.startFen)
                    appState.setReviewTarget(
                        ReviewTargetGame(
                            gameId = g.id,
                            white = g.white,
                            black = g.black,
                            result = g.result,
                            startFen = g.startFen,
                            fens = fens,
                            sans = g.movesSan.split(' ').filter { it.isNotBlank() },
                            ucis = g.movesUci.split(' ').filter { it.isNotBlank() },
                        )
                    )
                    onOpenReview()
                }.padding(14.dp),
            ) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("${g.white} vs ${g.black}", color = c.text, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodyMedium)
                    Text(g.result, color = c.accent, fontFamily = FontFamily.Monospace, fontWeight = FontWeight.Bold)
                }
                val acc = if (g.whiteAccuracy != null && g.blackAccuracy != null) {
                    "W ${"%.1f".format(g.whiteAccuracy)}% · B ${"%.1f".format(g.blackAccuracy)}%"
                } else "Tap to review"
                Text("$acc · ${g.engineUsed}${if (g.variant.isNotBlank()) " · ${g.variant}" else ""}", color = c.text3, style = MaterialTheme.typography.bodySmall)
            }
        }
    }
}

@Composable
fun WeaknessesScreen(database: GameDatabase, appState: HanbitAppState) {
    val c = LocalHanbitColors.current
    val league by appState.leagueRating.collectAsState()
    val puzzle by appState.puzzleRating.collectAsState()
    val sprint by appState.sprintBest.collectAsState()
    val weaknesses = remember { database.listWeaknesses() }

    Column(modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("League & Insights", color = c.text, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Column(modifier = Modifier.weight(1f).clip(MaterialTheme.shapes.medium).background(c.panel).padding(14.dp)) {
                Text("LEAGUE ELO", color = c.text3, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                Text("$league", color = c.accent, style = MaterialTheme.typography.headlineMedium, fontFamily = FontFamily.Monospace, fontWeight = FontWeight.ExtraBold)
            }
            Column(modifier = Modifier.weight(1f).clip(MaterialTheme.shapes.medium).background(c.panel).padding(14.dp)) {
                Text("PUZZLES", color = c.text3, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                Text("$puzzle", color = c.text, style = MaterialTheme.typography.headlineMedium, fontFamily = FontFamily.Monospace, fontWeight = FontWeight.ExtraBold)
                Text("Sprint best: $sprint", color = c.text3, style = MaterialTheme.typography.labelSmall)
            }
        }
        Text("Weak Spots by Phase", color = c.text, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall)
        if (weaknesses.isEmpty()) {
            Text("Review your games to automatically pinpoint Opening, Middlegame, and Endgame weak spots.", color = c.text3, style = MaterialTheme.typography.bodySmall)
        }
        weaknesses.forEach { w ->
            Row(
                modifier = Modifier.fillMaxWidth().clip(MaterialTheme.shapes.medium).background(c.panel).padding(14.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Text(w.category, color = c.text, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall)
                Text("? ${w.mistakes}  × ${w.misses}  ?? ${w.blunders}", color = c.lossText, fontFamily = FontFamily.Monospace, style = MaterialTheme.typography.bodySmall)
            }
        }
    }
}

@Composable
fun ImportScreen(database: GameDatabase, appState: HanbitAppState, onReviewed: () -> Unit) {
    val c = LocalHanbitColors.current
    var pgn by remember { mutableStateOf("") }
    var status by remember { mutableStateOf("Paste PGN from Lichess or chess.com") }
    // the old app's backup, imported one-way
    var backupJson by remember { mutableStateOf("") }
    var backupStatus by remember { mutableStateOf("") }

    Column(modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Import Game", color = c.text, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)
        OutlinedTextField(
            value = pgn,
            onValueChange = { pgn = it },
            label = { Text("PGN") },
            modifier = Modifier.fillMaxWidth().height(190.dp),
        )
        Button(
            onClick = {
                if (!HanbitNative.isLoaded) {
                    status = "Rust FFI not linked yet — run the CI build to enable native PGN parsing."
                    return@Button
                }
                val parsed = runCatching { JSONObject(HanbitNative.parsePgnJson(pgn)) }.getOrNull()
                if (parsed?.optBoolean("ok") == true) {
                    val fensArr = parsed.getJSONArray("fens")
                    val sansArr = parsed.getJSONArray("sans")
                    val ucisArr = parsed.getJSONArray("ucis")
                    val tags = parsed.optJSONObject("tags")
                    val white = tags?.optString("White")?.ifBlank { "White" } ?: "White"
                    val black = tags?.optString("Black")?.ifBlank { "Black" } ?: "Black"
                    val result = parsed.optString("result", "*")
                    val startFen = parsed.optString("startFen")
                    val fens = List(fensArr.length()) { fensArr.getString(it) }
                    val sans = List(sansArr.length()) { sansArr.getString(it) }
                    val ucis = List(ucisArr.length()) { ucisArr.getString(it) }
                    val id = database.saveGame(
                        SavedGameRecord(
                            white = white,
                            black = black,
                            result = result,
                            pgn = pgn,
                            startFen = startFen,
                            movesUci = ucis.joinToString(" "),
                            movesSan = sans.joinToString(" "),
                            variant = "",
                            engineUsed = "imported",
                            whiteAccuracy = null,
                            blackAccuracy = null,
                            timestampMs = System.currentTimeMillis(),
                        )
                    )
                    appState.refreshGames()
                    appState.setReviewTarget(ReviewTargetGame(id, white, black, result, startFen, fens, sans, ucis))
                    onReviewed()
                } else {
                    status = "Could not parse PGN: ${parsed?.optString("error") ?: "invalid input"}"
                }
            },
            colors = ButtonDefaults.buttonColors(containerColor = c.accent, contentColor = Color.White),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text("Parse, Save & Review", fontWeight = FontWeight.ExtraBold)
        }
        Spacer(Modifier.height(4.dp))
        Text(status, color = c.text3, style = MaterialTheme.typography.bodySmall)

        OutlinedTextField(
            value = backupJson,
            onValueChange = { backupJson = it },
            label = { Text("Backup JSON (old app: Profile → Backup)") },
            modifier = Modifier.fillMaxWidth().height(140.dp),
        )
        Button(
            onClick = {
                runCatching { app.hanbit.chess.core.parseBackup(backupJson) }
                    .onSuccess { backup ->
                        val report = database.importBackup(backup)
                        appState.refreshGames()
                        backupStatus = "Imported ${report.games} games · ${report.rows.values.sum()} rows · ${report.lessons} lessons" + if (report.settings) " · settings" else ""
                    }
                    .onFailure { backupStatus = "Not a valid backup: ${it.message}" }
            },
            colors = ButtonDefaults.buttonColors(containerColor = c.accent, contentColor = Color.White),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text("Import Backup", fontWeight = FontWeight.ExtraBold)
        }
        Text(backupStatus, color = c.text3, style = MaterialTheme.typography.bodySmall)
    }
}
