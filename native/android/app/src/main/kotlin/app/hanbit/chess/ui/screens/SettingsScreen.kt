package app.hanbit.chess.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.hanbit.chess.core.AppThemeMode
import app.hanbit.chess.core.BoardTheme
import app.hanbit.chess.core.EngineMode
import app.hanbit.chess.core.EngineService
import app.hanbit.chess.core.HANBIT_LANGUAGES
import app.hanbit.chess.core.HANBIT_PIECE_SETS
import app.hanbit.chess.core.HANBIT_SOUND_PACKS
import app.hanbit.chess.core.HanbitNative
import app.hanbit.chess.core.HanbitPreferences
import app.hanbit.chess.core.PieceCache
import app.hanbit.chess.core.SoundEvent
import app.hanbit.chess.core.SoundManager
import app.hanbit.chess.ui.components.BoardCanvas
import app.hanbit.chess.ui.theme.LocalHanbitColors

@Composable
fun SettingsScreen(
    engineService: EngineService,
    prefs: HanbitPreferences,
    soundManager: SoundManager,
    pieceCache: PieceCache,
) {
    val c = LocalHanbitColors.current
    val s by prefs.state.collectAsState()
    val engines = remember { engineService.availability() }

    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Text("Settings", color = c.text, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)

        // Live board & piece set preview
        Column(
            modifier = Modifier.fillMaxWidth().clip(MaterialTheme.shapes.medium).background(c.panel).padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("Board & 9 Vector SVG Piece Sets", color = c.text, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall)
            BoardCanvas(
                fen = "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4",
                pieceCache = pieceCache,
                pieceSet = s.pieceSet,
                showCoords = s.showCoords,
            )
            Row(modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                HANBIT_PIECE_SETS.forEach { ps ->
                    val on = s.pieceSet == ps
                    HanbitChip(ps.replaceFirstChar { it.uppercase() }, on) { prefs.update { it.copy(pieceSet = ps) } }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                BoardTheme.entries.forEach { bt ->
                    val on = s.boardTheme == bt
                    HanbitChip(bt.label, on) { prefs.update { it.copy(boardTheme = bt) } }
                }
            }
            SettingSwitchRow("Show Coordinates", s.showCoords) { v -> prefs.update { it.copy(showCoords = v) } }
            SettingSwitchRow("Auto-Queen Promotion", s.autoQueen) { v -> prefs.update { it.copy(autoQueen = v) } }
        }

        // Sound packs & haptics
        Column(
            modifier = Modifier.fillMaxWidth().clip(MaterialTheme.shapes.medium).background(c.panel).padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("Sound & Feel", color = c.text, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall)
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                HANBIT_SOUND_PACKS.forEach { pack ->
                    val on = s.soundPack == pack
                    HanbitChip(pack.replaceFirstChar { it.uppercase() }, on) {
                        prefs.update { it.copy(soundPack = pack) }
                        soundManager.loadPack(pack)
                        soundManager.play(SoundEvent.MOVE, pack, true)
                    }
                }
            }
            SettingSwitchRow("Sound Effects (SoundPool)", s.soundsEnabled) { v -> prefs.update { it.copy(soundsEnabled = v) } }
            SettingSwitchRow("Haptic Feedback", s.hapticsEnabled) { v -> prefs.update { it.copy(hapticsEnabled = v) } }
        }

        // Engines & Hybrid NNUE
        Column(
            modifier = Modifier.fillMaxWidth().clip(MaterialTheme.shapes.medium).background(c.panel).padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("Engines & Hybrid NNUE", color = c.text, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall)
            Text(
                "Rust Core (libhanbit_ffi.so): ${if (HanbitNative.isLoaded) "Loaded ✓" else "Missing"}",
                color = if (HanbitNative.isLoaded) c.winText else c.warn,
                style = MaterialTheme.typography.bodySmall,
                fontFamily = FontFamily.Monospace,
            )
            engines.forEach { info ->
                Row(
                    modifier = Modifier.fillMaxWidth().clip(MaterialTheme.shapes.small).background(c.panel2).padding(10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column {
                        Text(info.kind.displayName, color = c.text, fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodyMedium)
                        Text(
                            "${info.kind.libName} · ${if (info.installed) "${info.sizeBytes / 1024 / 1024} MB" else "CI build"} · NNUE: ${if (info.nnueReady) "Ready" else "Hybrid"}",
                            color = c.text3,
                            style = MaterialTheme.typography.labelSmall,
                        )
                    }
                    Text(if (info.installed) "READY" else "PENDING", color = if (info.installed) c.winText else c.warn, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.labelSmall)
                }
            }
            Spacer(Modifier.height(2.dp))
            Row(modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                EngineMode.entries.forEach { m ->
                    val on = s.engineMode == m
                    HanbitChip(m.label, on) { prefs.update { it.copy(engineMode = m) } }
                }
            }
            Text("Threads: ${s.threads}", color = c.text2, style = MaterialTheme.typography.bodySmall)
            Slider(value = s.threads.toFloat(), onValueChange = { v -> prefs.update { it.copy(threads = v.toInt().coerceIn(1, 8)) } }, valueRange = 1f..8f, steps = 6)
            Text("Hash Memory: ${s.hashMb} MB", color = c.text2, style = MaterialTheme.typography.bodySmall)
            Slider(value = s.hashMb.toFloat(), onValueChange = { v -> prefs.update { it.copy(hashMb = v.toInt().coerceIn(16, 256)) } }, valueRange = 16f..256f, steps = 7)
        }

        // Theme & 8 languages
        Column(
            modifier = Modifier.fillMaxWidth().clip(MaterialTheme.shapes.medium).background(c.panel).padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("Theme & Language (8 Bundled)", color = c.text, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall)
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                AppThemeMode.entries.forEach { tm ->
                    val on = s.themeMode == tm
                    HanbitChip(tm.label, on) { prefs.update { it.copy(themeMode = tm) } }
                }
            }
            SettingSwitchRow("High Contrast Mode", s.highContrast) { v -> prefs.update { it.copy(highContrast = v) } }
            Row(modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                HANBIT_LANGUAGES.forEach { (code, name) ->
                    val on = s.language == code
                    HanbitChip(name, on) { prefs.update { it.copy(language = code) } }
                }
            }
        }
    }
}

@Composable
private fun SettingSwitchRow(label: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    val c = LocalHanbitColors.current
    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
        Text(label, color = c.text, style = MaterialTheme.typography.bodyMedium)
        Switch(checked = checked, onCheckedChange = onChange)
    }
}

/** A selectable chip: the one look for every option row in Settings. */
@Composable
private fun HanbitChip(label: String, selected: Boolean, onClick: () -> Unit) {
    val c = LocalHanbitColors.current
    Text(
        label,
        color = if (selected) Color.White else c.text2,
        fontWeight = FontWeight.Bold,
        style = MaterialTheme.typography.labelMedium,
        modifier = Modifier
            .clip(MaterialTheme.shapes.small)
            .background(if (selected) c.accent else c.raise)
            .clickable(onClick = onClick)
            .padding(horizontal = 10.dp, vertical = 6.dp),
    )
}
