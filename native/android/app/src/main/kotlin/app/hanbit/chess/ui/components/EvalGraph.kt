package app.hanbit.chess.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.unit.dp
import app.hanbit.chess.core.MoveQuality

data class EvalPoint(
    val ply: Int,
    val whiteWinPercent: Float,
    val quality: MoveQuality? = null,
)

/**
 * Interactive win% area graph matching DESIGN.md `EvalGraph`:
 * - White advantage area above the 50% centerline
 * - Key-move dots colored by move quality (`!!`, `!`, `?`, `??`, `×`)
 * - Vertical crosshair at `currentPly`
 * - Tap or drag horizontally to seek straight to any move!
 */
@Composable
fun EvalGraph(
    points: List<EvalPoint>,
    currentPly: Int,
    onSeekPly: (Int) -> Unit,
    modifier: Modifier = Modifier,
) {
    Canvas(
        modifier = modifier
            .fillMaxWidth()
            .height(92.dp)
            .clip(MaterialTheme.shapes.medium)
            .background(Color(0xFF15111F))
            .pointerInput(points) {
                detectTapGestures { offset ->
                    if (points.size > 1) {
                        val idx = ((offset.x / size.width) * (points.size - 1))
                            .toInt()
                            .coerceIn(0, points.lastIndex)
                        onSeekPly(points[idx].ply)
                    }
                }
            }
            .pointerInput(points) {
                detectHorizontalDragGestures { change, _ ->
                    if (points.size > 1) {
                        change.consume()
                        val idx = ((change.position.x / size.width) * (points.size - 1))
                            .toInt()
                            .coerceIn(0, points.lastIndex)
                        onSeekPly(points[idx].ply)
                    }
                }
            },
    ) {
        val w = size.width
        val h = size.height
        val midY = h / 2f

        // Centerline (0.0 equal position)
        drawLine(
            color = Color(0xFF352A45),
            start = Offset(0f, midY),
            end = Offset(w, midY),
            strokeWidth = 1.5f,
        )

        if (points.size < 2) return@Canvas

        fun xAt(i: Int): Float = (i.toFloat() / (points.size - 1)) * w
        fun yAt(win: Float): Float = h - (win.coerceIn(0f, 100f) / 100f) * h

        val area = Path().apply {
            moveTo(0f, h)
            points.forEachIndexed { i, p ->
                lineTo(xAt(i), yAt(p.whiteWinPercent))
            }
            lineTo(w, h)
            close()
        }
        drawPath(area, color = Color(0xE8F0EDF5))

        val stroke = Path().apply {
            points.forEachIndexed { i, p ->
                val x = xAt(i)
                val y = yAt(p.whiteWinPercent)
                if (i == 0) moveTo(x, y) else lineTo(x, y)
            }
        }
        drawPath(stroke, color = Color(0xFF8B5CF6), style = Stroke(width = 2.5f))

        // Key-move dots
        points.forEachIndexed { i, p ->
            val q = p.quality ?: return@forEachIndexed
            if (q in listOf(MoveQuality.BRILLIANT, MoveQuality.GREAT, MoveQuality.MISS, MoveQuality.MISTAKE, MoveQuality.BLUNDER)) {
                val center = Offset(xAt(i), yAt(p.whiteWinPercent))
                drawCircle(color = Color(q.colorHex), radius = 6f, center = center)
                drawCircle(color = Color(0xFF15111F), radius = 6f, center = center, style = Stroke(width = 1.5f))
            }
        }

        // Crosshair at active ply
        val activeIdx = points.indexOfFirst { it.ply == currentPly }
        if (activeIdx >= 0) {
            val cx = xAt(activeIdx)
            drawLine(color = Color(0xFF8B5CF6), start = Offset(cx, 0f), end = Offset(cx, h), strokeWidth = 2.5f)
            drawCircle(
                color = Color(0xFF8B5CF6),
                radius = 7f,
                center = Offset(cx, yAt(points[activeIdx].whiteWinPercent)),
            )
        }
    }
}
