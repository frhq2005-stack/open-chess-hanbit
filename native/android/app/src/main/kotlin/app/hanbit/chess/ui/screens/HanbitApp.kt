package app.hanbit.chess.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoGraph
import androidx.compose.material.icons.rounded.Extension
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Menu
import androidx.compose.material.icons.rounded.School
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.SportsEsports
import androidx.compose.material.icons.rounded.TrendingUp
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.hanbit.chess.core.AssetRepository
import app.hanbit.chess.core.EngineService
import app.hanbit.chess.core.GameDatabase
import app.hanbit.chess.core.HanbitAppState
import app.hanbit.chess.core.HanbitPreferences
import app.hanbit.chess.core.PieceCache
import app.hanbit.chess.core.SoundManager
import app.hanbit.chess.core.VariantSpec
import app.hanbit.chess.ui.theme.LocalHanbitColors

enum class HanbitRoute(val label: String, val icon: ImageVector) {
    HOME("Home", Icons.Rounded.Home),
    PLAY("Play", Icons.Rounded.SportsEsports),
    PUZZLES("Puzzles", Icons.Rounded.Extension),
    LEARN("Learn", Icons.Rounded.School),
    ANALYSIS("Analysis", Icons.Rounded.AutoGraph),
    REVIEW("Review", Icons.Rounded.AutoGraph),
    VARIANTS("Variants", Icons.Rounded.SportsEsports),
    OPENINGS("Openings", Icons.Rounded.School),
    GAMES("Games", Icons.Rounded.History),
    WEAKNESSES("Insights", Icons.Rounded.TrendingUp),
    IMPORT("Import", Icons.Rounded.Extension),
    SETTINGS("Settings", Icons.Rounded.Settings),
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HanbitApp(
    engineService: EngineService,
    prefs: HanbitPreferences,
    pieceCache: PieceCache,
    soundManager: SoundManager,
    assetsRepo: AssetRepository,
    database: GameDatabase,
    appState: HanbitAppState,
) {
    val c = LocalHanbitColors.current
    var route by remember { mutableStateOf(HanbitRoute.HOME) }
    var activeVariant by remember { mutableStateOf<VariantSpec?>(null) }
    var showMore by remember { mutableStateOf(false) }
    // Android's back: the sheet first, then the last screen, never the whole app from a sub-screen
    BackHandler(enabled = showMore) { showMore = false }
    BackHandler(enabled = !showMore && route != HanbitRoute.HOME) { route = HanbitRoute.HOME }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(c.bg)
            .windowInsetsPadding(WindowInsets.safeDrawing),
    ) {
        Box(modifier = Modifier.weight(1f).fillMaxWidth()) {
            when (route) {
                HanbitRoute.HOME -> HomeScreen(
                    engineService = engineService,
                    assetsRepo = assetsRepo,
                    appState = appState,
                    pieceCache = pieceCache,
                    prefs = prefs,
                    onNavigate = { route = it },
                )
                HanbitRoute.PLAY -> PlayScreen(
                    engineService = engineService,
                    prefs = prefs,
                    pieceCache = pieceCache,
                    soundManager = soundManager,
                    database = database,
                    appState = appState,
                    variant = activeVariant,
                    onClearVariant = { activeVariant = null },
                    onOpenReview = { route = HanbitRoute.REVIEW },
                )
                HanbitRoute.ANALYSIS -> AnalysisScreen(
                    engineService = engineService,
                    prefs = prefs,
                    pieceCache = pieceCache,
                    soundManager = soundManager,
                    assetsRepo = assetsRepo,
                )
                HanbitRoute.REVIEW -> ReviewScreen(
                    engineService = engineService,
                    prefs = prefs,
                    pieceCache = pieceCache,
                    database = database,
                    appState = appState,
                    assetsRepo = assetsRepo,
                )
                HanbitRoute.PUZZLES -> PuzzlesScreen(
                    assetsRepo = assetsRepo,
                    prefs = prefs,
                    pieceCache = pieceCache,
                    soundManager = soundManager,
                    appState = appState,
                )
                HanbitRoute.LEARN -> LearnScreen(
                    assetsRepo = assetsRepo,
                    prefs = prefs,
                    pieceCache = pieceCache,
                    soundManager = soundManager,
                    appState = appState,
                )
                HanbitRoute.VARIANTS -> VariantsScreen(
                    onPickVariant = { spec ->
                        activeVariant = spec
                        route = HanbitRoute.PLAY
                    },
                )
                HanbitRoute.OPENINGS -> OpeningsScreen(assetsRepo = assetsRepo)
                HanbitRoute.GAMES -> GamesHistoryScreen(
                    appState = appState,
                    onOpenReview = { route = HanbitRoute.REVIEW },
                )
                HanbitRoute.WEAKNESSES -> WeaknessesScreen(
                    database = database,
                    appState = appState,
                )
                HanbitRoute.IMPORT -> ImportScreen(
                    database = database,
                    appState = appState,
                    onReviewed = { route = HanbitRoute.REVIEW },
                )
                HanbitRoute.SETTINGS -> SettingsScreen(
                    engineService = engineService,
                    prefs = prefs,
                    soundManager = soundManager,
                    pieceCache = pieceCache,
                )
            }
        }

        // Bottom bar matches DESIGN.md: Home, Play, Puzzles, Learn, More
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(c.bgRail)
                .navigationBarsPadding()
                .padding(vertical = 6.dp, horizontal = 4.dp),
            horizontalArrangement = Arrangement.SpaceEvenly,
        ) {
            val primary = listOf(HanbitRoute.HOME, HanbitRoute.PLAY, HanbitRoute.PUZZLES, HanbitRoute.LEARN)
            primary.forEach { tab ->
                val selected = route == tab
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .clip(MaterialTheme.shapes.small)
                        .clickable {
                            if (tab == HanbitRoute.PLAY) activeVariant = null
                            route = tab
                        }
                        .padding(vertical = 4.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Box(
                        modifier = Modifier
                            .height(3.dp)
                            .fillMaxWidth(0.45f)
                            .background(if (selected) c.accent else Color.Transparent, RoundedCornerShape(2.dp)),
                    )
                    Spacer(Modifier.height(4.dp))
                    Icon(
                        imageVector = tab.icon,
                        contentDescription = tab.label,
                        tint = if (selected) c.text else c.text3,
                        modifier = Modifier.size(22.dp),
                    )
                    Text(
                        text = tab.label,
                        color = if (selected) c.text else c.text3,
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal,
                    )
                }
            }

            Column(
                modifier = Modifier
                    .weight(1f)
                    .clip(MaterialTheme.shapes.small)
                    .clickable { showMore = true }
                    .padding(vertical = 4.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Box(modifier = Modifier.height(3.dp))
                Spacer(Modifier.height(4.dp))
                Icon(Icons.Rounded.Menu, contentDescription = "More", tint = c.text3, modifier = Modifier.size(22.dp))
                Text("More", color = c.text3, style = MaterialTheme.typography.labelSmall)
            }
        }
    }

    if (showMore) {
        ModalBottomSheet(
            onDismissRequest = { showMore = false },
            containerColor = c.panel,
        ) {
            Column(
                modifier = Modifier.fillMaxWidth().padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text("More in Hanbit", color = c.text, fontWeight = FontWeight.ExtraBold, style = MaterialTheme.typography.titleLarge)
                Spacer(Modifier.height(2.dp))
                val extras = listOf(
                    HanbitRoute.ANALYSIS to "Stockfish, Reckless & Dual Consensus",
                    HanbitRoute.REVIEW to "Game review, EvalGraph & accuracy",
                    HanbitRoute.VARIANTS to "All 18 variants via Fairy-Stockfish",
                    HanbitRoute.OPENINGS to "Opening encyclopedia & repertoire",
                    HanbitRoute.GAMES to "Saved games & review history",
                    HanbitRoute.WEAKNESSES to "League Elo & weak-spot insights",
                    HanbitRoute.IMPORT to "Import PGN from Lichess or chess.com",
                    HanbitRoute.SETTINGS to "Pieces, sounds, engines & hybrid NNUE",
                )
                extras.forEach { (r, desc) ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(MaterialTheme.shapes.medium)
                            .background(c.panel2)
                            .clickable {
                                route = r
                                showMore = false
                            }
                            .padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(r.icon, contentDescription = null, tint = c.accent, modifier = Modifier.size(22.dp))
                        Spacer(Modifier.size(12.dp))
                        Column {
                            Text(r.label, color = c.text, fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.titleSmall)
                            Text(desc, color = c.text3, style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
                Spacer(Modifier.height(10.dp))
            }
        }
    }
}
