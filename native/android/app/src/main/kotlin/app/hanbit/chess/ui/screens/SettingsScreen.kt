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
        Text("Settings", color = c.text, fontSize = 26.sp, fontWeight = FontWeight.ExtraBold)

        // Live board & piece set preview
        Column(
            modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).background(c.panel).padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("Board & 9 Vector SVG Piece Sets", color = c.text, fontWeight = FontWeight.Bold, fontSize = 16.sp)
            BoardCanvas(
                fen = "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4",
                pieceCache = pieceCache,
                pieceSet = s.pieceSet,
                showCoords = s.showCoords,
            )
            Row(modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                HANBIT_PIECE_SETS.forEach { ps ->
                    val on = s.pieceSet == ps
                    Text(
                        ps.replaceFirstChar { it.uppercase() },
                        color = if (on) Color(0xFF141E0B) else c.text2,
                        fontWeight = FontWeight.Bold,
                        fontSize = 12.sp,
                        modifier = Modifier.clip(RoundedCornerShape(8.dp)).background(if (on) c.accent else c.raise).clickable { prefs.update { it.copy(pieceSet = ps) } }.padding(horizontal = 10.dp, vertical = 6.dp),
                    )
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                BoardTheme.entries.forEach { bt ->
                    val on = s.boardTheme == bt
                    Text(
                        bt.label,
                        color = if (on) Color(0xFF141E0B) else c.text2,
                        fontWeight = FontWeight.Bold,
                        fontSize = 12.sp,
                        modifier = Modifier.clip(RoundedCornerShape(8.dp)).background(if (on) c.accent else c.raise).clickable { prefs.update { it.copy(boardTheme = bt) } }.padding(horizontal = 10.dp, vertical = 6.dp),
                    )
                }
            }
            SettingSwitchRow("Show Coordinates", s.showCoords) { v -> prefs.update { it.copy(showCoords = v) } }
            SettingSwitchRow("Auto-Queen Promotion", s.autoQueen) { v -> prefs.update { it.copy(autoQueen = v) } }
        }

        // Sound packs & haptics
        Column(
            modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).background(c.panel).padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("Sound & Feel", color = c.text, fontWeight = FontWeight.Bold, fontSize = 16.sp)
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                HANBIT_SOUND_PACKS.forEach { pack ->
                    val on = s.soundPack == pack
                    Text(
                        pack.replaceFirstChar { it.uppercase() },
                        color = if (on) Color(0xFF141E0B) else c.text2,
                        fontWeight = FontWeight.Bold,
                        fontSize = 12.sp,
                        modifier = Modifier.clip(RoundedCornerShape(8.dp)).background(if (on) c.accent else c.raise).clickable {
                            prefs.update { it.copy(soundPack = pack) }
                            soundManager.loadPack(pack)
                            soundManager.play(SoundEvent.MOVE, pack, true)
                        }.padding(horizontal = 10.dp, vertical = 6.dp),
                    )
                }
            }
            SettingSwitchRow("Sound Effects (SoundPool)", s.soundsEnabled) { v -> prefs.update { it.copy(soundsEnabled = v) } }
            SettingSwitchRow("Haptic Feedback", s.hapticsEnabled) { v -> prefs.update { it.copy(hapticsEnabled = v) } }
        }

        // Engines & Hybrid NNUE
        Column(
            modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).background(c.panel).padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("Engines & Hybrid NNUE", color = c.text, fontWeight = FontWeight.Bold, fontSize = 16.sp)
            Text(
                "Rust Core (libhanbit_ffi.so): ${if (HanbitNative.isLoaded) "Loaded ✓" else "Missing"}",
                color = if (HanbitNative.isLoaded) c.winText else c.warn,
                fontSize = 13.sp,
                fontFamily = FontFamily.Monospace,
            )
            engines.forEach { info ->
                Row(
                    modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(8.dp)).background(c.panel2).padding(10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column {
                        Text(info.kind.displayName, color = c.text, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                        Text(
                            "${info.kind.libName} · ${if (info.installed) "${info.sizeBytes / 1024 / 1024} MB" else "CI build"} · NNUE: ${if (info.nnueReady) "Ready" else "Hybrid"}",
                            color = c.text3,
                            fontSize = 11.sp,
                        )
                    }
                    Text(if (info.installed) "READY" else "PENDING", color = if (info.installed) c.winText else c.warn, fontWeight = FontWeight.Bold, fontSize = 11.sp)
                }
            }
            Spacer(Modifier.height(2.dp))
            Row(modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                EngineMode.entries.forEach { m ->
                    val on = s.engineMode == m
                    Text(
                        m.label,
                        color = if (on) Color(0xFF141E0B) else c.text2,
                        fontWeight = FontWeight.Bold,
                        fontSize = 12.sp,
                        modifier = Modifier.clip(RoundedCornerShape(8.dp)).background(if (on) c.accent else c.raise).clickable { prefs.update { it.copy(engineMode = m) } }.padding(horizontal = 10.dp, vertical = 6.dp),
                    )
                }
            }
            Text("Threads: ${s.threads}", color = c.text2, fontSize = 13.sp)
            Slider(value = s.threads.toFloat(), onValueChange = { v -> prefs.update { it.copy(threads = v.toInt().coerceIn(1, 8)) } }, valueRange = 1f..8f, steps = 6)
            Text("Hash Memory: ${s.hashMb} MB", color = c.text2, fontSize = 13.sp)
            Slider(value = s.hashMb.toFloat(), onValueChange = { v -> prefs.update { it.copy(hashMb = v.toInt().coerceIn(16, 256)) } }, valueRange = 16f..256f, steps = 7)
        }

        // Theme & 8 languages
        Column(
            modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).background(c.panel).padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("Theme & Language (8 Bundled)", color = c.text, fontWeight = FontWeight.Bold, fontSize = 16.sp)
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                AppThemeMode.entries.forEach { tm ->
                    val on = s.themeMode == tm
                    Text(
                        tm.label,
                        color = if (on) Color(0xFF141E0B) else c.text2,
                        fontWeight = FontWeight.Bold,
                        fontSize = 12.sp,
                        modifier = Modifier.clip(RoundedCornerShape(8.dp)).background(if (on) c.accent else c.raise).clickable { prefs.update { it.copy(themeMode = tm) } }.padding(horizontal = 12.dp, vertical = 6.dp),
                    )
                }
            }
            SettingSwitchRow("High Contrast Mode", s.highContrast) { v -> prefs.update { it.copy(highContrast = v) } }
            Row(modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                HANBIT_LANGUAGES.forEach { (code, name) ->
                    val on = s.language == code
                    Text(
                        name,
                        color = if (on) Color(0xFF141E0B) else c.text2,
                        fontWeight = FontWeight.Bold,
                        fontSize = 12.sp,
                        modifier = Modifier.clip(RoundedCornerShape(8.dp)).background(if (on) c.accent else c.raise).clickable { prefs.update { it.copy(language = code) } }.padding(horizontal = 10.dp, vertical = 6.dp),
                    )
                }
            }
        }
    }
}

@Composable
private fun SettingSwitchRow(label: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    val c = LocalHanbitColors.current
    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
        Text(label, color = c.text, fontSize = 14.sp)
        Switch(checked = checked, onCheckedChange = onChange)
    }
}
