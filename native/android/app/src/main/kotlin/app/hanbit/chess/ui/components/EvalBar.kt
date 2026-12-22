package app.hanbit.chess.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.hanbit.chess.core.Score

/** Smooth horizontal eval bar for mobile portrait boards (animated 250ms per DESIGN.md). */
@Composable
fun EvalStrip(
    score: Score?,
    modifier: Modifier = Modifier,
) {
    val targetFrac = ((score?.whiteWinPercent() ?: 50f) / 100f).coerceIn(0.03f, 0.97f)
    val frac by animateFloatAsState(
        targetValue = targetFrac,
        animationSpec = tween(durationMillis = 250),
        label = "eval_frac",
    )
    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(22.dp)
            .clip(MaterialTheme.shapes.small)
            .background(Color(0xFF302441)),
    ) {
        Row(modifier = Modifier.fillMaxWidth().fillMaxHeight()) {
            Box(
                modifier = Modifier
                    .fillMaxHeight()
                    .fillMaxWidth(frac)
                    .background(Color(0xFFF0EDF5)),
            )
        }
        val text = score?.display() ?: "0.0"
        val align = if (frac >= 0.5f) Alignment.CenterStart else Alignment.CenterEnd
        val textColor = if (frac >= 0.5f) Color(0xFF1B1627) else Color(0xFFF0EDF5)
        Text(
            text = text,
            color = textColor,
            style = MaterialTheme.typography.labelSmall,
            fontWeight = FontWeight.Bold,
            fontFamily = FontFamily.Monospace,
            modifier = Modifier.align(align).padding(horizontal = 8.dp),
        )
    }
}
