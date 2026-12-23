package app.hanbit.chess.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.hanbit.chess.ui.theme.LocalHanbitColors

/** Compact one-line move strip for phones (matches DESIGN.md MoveStrip). */
@Composable
fun MoveStrip(
    movesSan: List<String>,
    currentPly: Int,
    onSelectPly: (Int) -> Unit,
    modifier: Modifier = Modifier,
) {
    val c = LocalHanbitColors.current
    Row(
        modifier = modifier
            .fillMaxWidth()
            .clip(MaterialTheme.shapes.small)
            .background(c.panel2)
            .horizontalScroll(rememberScrollState())
            .padding(horizontal = 8.dp, vertical = 6.dp),
        horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        if (movesSan.isEmpty()) {
            Text("Start position", color = c.text3, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(horizontal = 6.dp, vertical = 4.dp))
            return@Row
        }
        movesSan.forEachIndexed { idx, san ->
            val ply = idx + 1
            val isCurrent = ply == currentPly
            val prefix = if (idx % 2 == 0) "${idx / 2 + 1}. " else ""
            Box(
                modifier = Modifier
                    .clip(MaterialTheme.shapes.small)
                    .background(if (isCurrent) c.accent else c.panel)
                    .clickable { onSelectPly(ply) }
                    .padding(horizontal = 8.dp, vertical = 4.dp),
            ) {
                Text(
                    text = "$prefix$san",
                    color = if (isCurrent) androidx.compose.ui.graphics.Color.White else c.text2,
                    fontWeight = if (isCurrent) FontWeight.Bold else FontWeight.Medium,
                    style = MaterialTheme.typography.bodySmall,
                )
            }
        }
    }
}
