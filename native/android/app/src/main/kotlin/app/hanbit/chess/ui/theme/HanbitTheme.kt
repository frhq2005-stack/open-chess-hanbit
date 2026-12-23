package app.hanbit.chess.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import app.hanbit.chess.core.AppThemeMode
import app.hanbit.chess.core.BoardTheme

/**
 * The Hanbit design tokens, the same ones as `src/styles.css` and the DESIGN.md
 * addendum: the violet ground, four elevations, three radii and the 44 dp touch rule.
 */
data class HanbitColors(
    val bg: Color,
    val bgRail: Color,
    val panel: Color,
    val panel2: Color,
    val raise: Color,
    val raise2: Color,
    val line: Color,
    val lineStrong: Color,
    val text: Color,
    val text2: Color,
    val text3: Color,
    val accent: Color,
    val danger: Color,
    val warn: Color,
    val winText: Color,
    val lossText: Color,
    val sqLight: Color,
    val sqDark: Color,
    val isDark: Boolean,
)

private fun darkColors(highContrast: Boolean, boardTheme: BoardTheme) = HanbitColors(
    bg = Color(0xFF0B0910),
    bgRail = Color(0xFF100D17),
    panel = Color(0xFF15111F),
    panel2 = Color(0xFF1B1627),
    raise = Color(0xFF241C33),
    raise2 = Color(0xFF302441),
    line = Color(0xFF352A45),
    lineStrong = Color(0xFF75648D),
    text = Color(0xFFF0EDF5),
    text2 = if (highContrast) Color(0xFFD8D3E1) else Color(0xFFC0B8CC),
    text3 = if (highContrast) Color(0xFFC0B8CC) else Color(0xFFA39AAF),
    accent = if (highContrast) Color(0xFFA078FF) else Color(0xFF8B5CF6),
    danger = Color(0xFFE47783),
    warn = Color(0xFFE6B86C),
    winText = Color(0xFF86D7AA),
    lossText = Color(0xFFF09AA4),
    sqLight = Color(boardTheme.lightHex),
    sqDark = Color(boardTheme.darkHex),
    isDark = true,
)

private fun lightColors(highContrast: Boolean, boardTheme: BoardTheme) = HanbitColors(
    bg = Color(0xFFF6F4FA),
    bgRail = Color(0xFFFFFFFF),
    panel = Color(0xFFFFFFFF),
    panel2 = Color(0xFFF2EFF7),
    raise = Color(0xFFE8E2F2),
    raise2 = Color(0xFFDDD4EA),
    line = Color(0xFFD8D0E4),
    lineStrong = Color(0xFF7A6A90),
    text = Color(0xFF1E1828),
    text2 = if (highContrast) Color(0xFF2F2A3A) else Color(0xFF4A4258),
    text3 = if (highContrast) Color(0xFF4A4258) else Color(0xFF6E657C),
    accent = if (highContrast) Color(0xFF6A3DD6) else Color(0xFF8B5CF6),
    danger = Color(0xFFB94B5A),
    warn = Color(0xFFB8863B),
    winText = Color(0xFF2F7A57),
    lossText = Color(0xFFB94B5A),
    sqLight = Color(boardTheme.lightHex),
    sqDark = Color(boardTheme.darkHex),
    isDark = false,
)

val LocalHanbitColors = staticCompositionLocalOf { darkColors(false, BoardTheme.PURPLE) }

/** Three radii: chips, cards and the sheet. */
val HanbitShapes = Shapes(
    extraSmall = RoundedCornerShape(6.dp),
    small = RoundedCornerShape(6.dp),
    medium = RoundedCornerShape(10.dp),
    large = RoundedCornerShape(10.dp),
    extraLarge = RoundedCornerShape(12.dp),
)

@Composable
fun HanbitTheme(
    themeMode: AppThemeMode = AppThemeMode.DARK,
    highContrast: Boolean = false,
    boardTheme: BoardTheme = BoardTheme.PURPLE,
    content: @Composable () -> Unit,
) {
    val isDark = when (themeMode) {
        AppThemeMode.DARK -> true
        AppThemeMode.LIGHT -> false
        AppThemeMode.SYSTEM -> isSystemInDarkTheme()
    }
    val colors = if (isDark) darkColors(highContrast, boardTheme) else lightColors(highContrast, boardTheme)

    val m3 = if (isDark) {
        darkColorScheme(
            primary = colors.accent,
            onPrimary = Color.White,
            primaryContainer = colors.raise,
            onPrimaryContainer = colors.text,
            secondary = colors.text2,
            onSecondary = colors.bg,
            background = colors.bg,
            onBackground = colors.text,
            surface = colors.panel,
            onSurface = colors.text,
            surfaceVariant = colors.raise,
            onSurfaceVariant = colors.text2,
            outline = colors.lineStrong,
            outlineVariant = colors.line,
            error = colors.danger,
            onError = Color.White,
        )
    } else {
        lightColorScheme(
            primary = colors.accent,
            onPrimary = Color.White,
            primaryContainer = colors.raise,
            onPrimaryContainer = colors.text,
            secondary = colors.text2,
            onSecondary = colors.panel,
            background = colors.bg,
            onBackground = colors.text,
            surface = colors.panel,
            onSurface = colors.text,
            surfaceVariant = colors.raise,
            onSurfaceVariant = colors.text2,
            outline = colors.lineStrong,
            outlineVariant = colors.line,
            error = colors.danger,
            onError = Color.White,
        )
    }

    CompositionLocalProvider(LocalHanbitColors provides colors) {
        MaterialTheme(colorScheme = m3, shapes = HanbitShapes, content = content)
    }
}
