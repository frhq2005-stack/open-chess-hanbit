package app.hanbit.chess.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import app.hanbit.chess.core.AppThemeMode
import app.hanbit.chess.core.BoardTheme

/** Exact design tokens ported directly from `DESIGN.md` & `src/styles.css`. */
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

val LocalHanbitColors = staticCompositionLocalOf {
    HanbitColors(
        bg = Color(0xFF302E2B),
        bgRail = Color(0xFF262421),
        panel = Color(0xFF262522),
        panel2 = Color(0xFF21201D),
        raise = Color(0xFF3C3A37),
        raise2 = Color(0xFF4B4847),
        line = Color(0xFF3F3D3A),
        lineStrong = Color(0xFF7D7973),
        text = Color(0xFFF1F0EF),
        text2 = Color(0xFFC3C2C1),
        text3 = Color(0xFF989795),
        accent = Color(0xFF81B64C),
        danger = Color(0xFFE35D4B),
        warn = Color(0xFFF2B43C),
        winText = Color(0xFF9FD46A),
        lossText = Color(0xFFF08A7C),
        sqLight = Color(0xFFEEEED2),
        sqDark = Color(0xFF769656),
        isDark = true,
    )
}

@Composable
fun HanbitTheme(
    themeMode: AppThemeMode = AppThemeMode.DARK,
    highContrast: Boolean = false,
    boardTheme: BoardTheme = BoardTheme.GREEN,
    content: @Composable () -> Unit,
) {
    val isDark = when (themeMode) {
        AppThemeMode.DARK -> true
        AppThemeMode.LIGHT -> false
        AppThemeMode.SYSTEM -> isSystemInDarkTheme()
    }
    val colors = if (isDark) {
        HanbitColors(
            bg = Color(0xFF302E2B),
            bgRail = Color(0xFF262421),
            panel = Color(0xFF262522),
            panel2 = Color(0xFF21201D),
            raise = Color(0xFF3C3A37),
            raise2 = Color(0xFF4B4847),
            line = Color(0xFF3F3D3A),
            lineStrong = Color(0xFF7D7973),
            text = Color(0xFFF1F0EF),
            text2 = if (highContrast) Color(0xFFE5E4E2) else Color(0xFFC3C2C1),
            text3 = if (highContrast) Color(0xFFB5B4B1) else Color(0xFF989795),
            accent = if (highContrast) Color(0xFF9BD163) else Color(0xFF81B64C),
            danger = Color(0xFFE35D4B),
            warn = Color(0xFFF2B43C),
            winText = Color(0xFF9FD46A),
            lossText = Color(0xFFF08A7C),
            sqLight = Color(boardTheme.lightHex),
            sqDark = Color(boardTheme.darkHex),
            isDark = true,
        )
    } else {
        HanbitColors(
            bg = Color(0xFFF1F0EE),
            bgRail = Color(0xFFFFFFFF),
            panel = Color(0xFFFFFFFF),
            panel2 = Color(0xFFF7F6F4),
            raise = Color(0xFFE8E6E3),
            raise2 = Color(0xFFDCDAD6),
            line = Color(0xFFE0DDD9),
            lineStrong = Color(0xFF858179),
            text = Color(0xFF22201D),
            text2 = if (highContrast) Color(0xFF2F2D2A) else Color(0xFF4C4A47),
            text3 = if (highContrast) Color(0xFF4C4A47) else Color(0xFF6F6C68),
            accent = if (highContrast) Color(0xFF5D8A2F) else Color(0xFF81B64C),
            danger = Color(0xFFE35D4B),
            warn = Color(0xFFF2B43C),
            winText = Color(0xFF3D6B1F),
            lossText = Color(0xFFA8321F),
            sqLight = Color(boardTheme.lightHex),
            sqDark = Color(boardTheme.darkHex),
            isDark = false,
        )
    }

    val m3 = if (isDark) {
        darkColorScheme(
            primary = colors.accent,
            onPrimary = Color(0xFF141E0B),
            background = colors.bg,
            onBackground = colors.text,
            surface = colors.panel,
            onSurface = colors.text,
            surfaceVariant = colors.raise,
            onSurfaceVariant = colors.text2,
            error = colors.danger,
        )
    } else {
        lightColorScheme(
            primary = colors.accent,
            onPrimary = Color.White,
            background = colors.bg,
            onBackground = colors.text,
            surface = colors.panel,
            onSurface = colors.text,
            surfaceVariant = colors.raise,
            onSurfaceVariant = colors.text2,
            error = colors.danger,
        )
    }

    CompositionLocalProvider(LocalHanbitColors provides colors) {
        MaterialTheme(colorScheme = m3, content = content)
    }
}
