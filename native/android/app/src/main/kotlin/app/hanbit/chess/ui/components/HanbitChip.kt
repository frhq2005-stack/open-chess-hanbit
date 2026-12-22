package app.hanbit.chess.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import app.hanbit.chess.ui.theme.LocalHanbitColors

/**
 * A selectable chip: the one look for every option row (settings, puzzle modes and themes).
 * White on the violet accent when selected - never the old green theme's dark text.
 */
@Composable
fun HanbitChip(label: String, selected: Boolean, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val c = LocalHanbitColors.current
    Text(
        label,
        color = if (selected) Color.White else c.text2,
        fontWeight = FontWeight.Bold,
        style = MaterialTheme.typography.labelMedium,
        modifier = modifier
            .clip(MaterialTheme.shapes.small)
            .background(if (selected) c.accent else c.raise)
            .clickable(onClick = onClick)
            .padding(horizontal = 10.dp, vertical = 6.dp),
    )
}
