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
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.hanbit.chess.core.AssetRepository
import app.hanbit.chess.core.EngineService
import app.hanbit.chess.core.HanbitAppState
import app.hanbit.chess.core.HanbitNative
import app.hanbit.chess.core.HanbitPreferences
import app.hanbit.chess.core.PieceCache
import app.hanbit.chess.core.PuzzleItem
import app.hanbit.chess.ui.components.BoardCanvas
import app.hanbit.chess.ui.theme.LocalHanbitColors

@Composable
fun HomeScreen(
    engineService: EngineService,
    assetsRepo: AssetRepository,
    appState: HanbitAppState,
    pieceCache: PieceCache,
    prefs: HanbitPreferences,
    onNavigate: (HanbitRoute) -> Unit,
) {
    val c = LocalHanbitColors.current
    val prefState by prefs.state.collectAsState()
    val puzzleRating by appState.puzzleRating.collectAsState()
    val leagueRating by appState.leagueRating.collectAsState()
    val sprintBest by appState.sprintBest.collectAsState()
    val games by appState.savedGames.collectAsState()

    val availability = remember { engineService.availability() }
    val installedCount = availability.count { it.installed }
    var daily by remember { mutableStateOf<PuzzleItem?>(null) }

    LaunchedEffect(Unit) {
        daily = assetsRepo.dailyPuzzle()
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text("Hanbit Chess", color = c.text, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)
        Text(
            "Pure native Android · Rust core · Free forever · 100% offline",
            color = c.text3,
            style = MaterialTheme.typography.bodySmall,
        )

        // Hero card: Play
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(MaterialTheme.shapes.large)
                .background(c.panel)
                .padding(16.dp),
        ) {
            Text("Play a game", color = c.text, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(4.dp))
            Text(
                "Stockfish 19, pure-Rust Reckless NNUE, club bots, 18 variants, or pass-and-play.",
                color = c.text2,
                style = MaterialTheme.typography.bodySmall,
            )
            Spacer(Modifier.height(12.dp))
            Button(
                onClick = { onNavigate(HanbitRoute.PLAY) },
                colors = ButtonDefaults.buttonColors(containerColor = c.accent, contentColor = Color.White),
                shape = MaterialTheme.shapes.medium,
                modifier = Modifier.fillMaxWidth().height(46.dp),
            ) {
                Text("Start Playing", fontWeight = FontWeight.ExtraBold, style = MaterialTheme.typography.titleSmall)
            }
        }

        // Stats bar
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            StatTile("League", "$leagueRating", Modifier.weight(1f)) { onNavigate(HanbitRoute.WEAKNESSES) }
            StatTile("Puzzles", "$puzzleRating", Modifier.weight(1f)) { onNavigate(HanbitRoute.PUZZLES) }
            StatTile("Sprint", "$sprintBest", Modifier.weight(1f)) { onNavigate(HanbitRoute.PUZZLES) }
            StatTile("Games", "${games.size}", Modifier.weight(1f)) { onNavigate(HanbitRoute.GAMES) }
        }

        // Engine Ecosystem status
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(MaterialTheme.shapes.medium)
                .background(c.panel2)
                .clickable { onNavigate(HanbitRoute.SETTINGS) }
                .padding(13.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    "Native Engines: $installedCount / ${availability.size} ready",
                    color = c.text,
                    fontWeight = FontWeight.Bold,
                    style = MaterialTheme.typography.bodyMedium,
                )
                Text(
                    "Rust FFI: ${if (HanbitNative.isLoaded) "Active" else "CI build needed"} · 104K puzzles · 9 piece sets",
                    color = c.text3,
                    style = MaterialTheme.typography.labelSmall,
                )
            }
            Text("Manage →", color = c.accent, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodySmall)
        }

        // Mode tiles
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            HomeTile("Analysis", "Dual Engine", c.panel, Modifier.weight(1f)) { onNavigate(HanbitRoute.ANALYSIS) }
            HomeTile("Variants", "18 Games", c.panel, Modifier.weight(1f)) { onNavigate(HanbitRoute.VARIANTS) }
            HomeTile("Review", "EvalGraph", c.panel, Modifier.weight(1f)) { onNavigate(HanbitRoute.REVIEW) }
        }

        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            HomeTile("Openings", "Encyclopedia", c.panel, Modifier.weight(1f)) { onNavigate(HanbitRoute.OPENINGS) }
            HomeTile("Learn", "Lessons & Endgames", c.panel, Modifier.weight(1f)) { onNavigate(HanbitRoute.LEARN) }
            HomeTile("Import", "PGN", c.panel, Modifier.weight(1f)) { onNavigate(HanbitRoute.IMPORT) }
        }

        // Daily Puzzle preview
        daily?.let { dp ->
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(MaterialTheme.shapes.large)
                    .background(c.panel)
                    .clickable { onNavigate(HanbitRoute.PUZZLES) }
                    .padding(14.dp),
            ) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Daily Puzzle", color = c.text, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall)
                    Text("Rating ${dp.rating}", color = c.accent, fontWeight = FontWeight.Bold, fontFamily = FontFamily.Monospace, style = MaterialTheme.typography.bodySmall)
                }
                Spacer(Modifier.height(8.dp))
                BoardCanvas(
                    fen = dp.fen,
                    pieceCache = pieceCache,
                    pieceSet = prefState.pieceSet,
                    showCoords = false,
                    onSquareTap = { onNavigate(HanbitRoute.PUZZLES) },
                )
            }
        }
    }
}

@Composable
private fun StatTile(label: String, value: String, modifier: Modifier = Modifier, onClick: () -> Unit) {
    val c = LocalHanbitColors.current
    Column(
        modifier = modifier
            .clip(MaterialTheme.shapes.medium)
            .background(c.panel)
            .clickable(onClick = onClick)
            .padding(10.dp),
    ) {
        Text(value, color = c.text, fontFamily = FontFamily.Monospace, fontWeight = FontWeight.ExtraBold, style = MaterialTheme.typography.titleMedium)
        Text(label, color = c.text3, style = MaterialTheme.typography.labelSmall)
    }
}

@Composable
private fun HomeTile(title: String, subtitle: String, bg: Color, modifier: Modifier = Modifier, onClick: () -> Unit) {
    val c = LocalHanbitColors.current
    Column(
        modifier = modifier
            .clip(MaterialTheme.shapes.medium)
            .background(bg)
            .clickable(onClick = onClick)
            .padding(12.dp),
    ) {
        Text(title, color = c.text, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodyMedium)
        Spacer(Modifier.height(2.dp))
        Text(subtitle, color = c.text3, style = MaterialTheme.typography.labelSmall)
    }
}
