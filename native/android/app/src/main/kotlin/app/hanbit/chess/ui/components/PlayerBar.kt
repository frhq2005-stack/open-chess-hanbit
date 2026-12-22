package app.hanbit.chess.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.hanbit.chess.ui.theme.LocalHanbitColors

@Composable
fun PlayerBar(
    name: String,
    subtitle: String,
    avatarLetter: String,
    avatarColor: Color,
    clockText: String? = null,
    isClockActive: Boolean = false,
    modifier: Modifier = Modifier,
) {
    val c = LocalHanbitColors.current
    Row(
        modifier = modifier
            .fillMaxWidth()
            .padding(vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier
                    .size(34.dp)
                    .clip(RoundedCornerShape(6.dp))
                    .background(avatarColor),
                contentAlignment = Alignment.Center,
            ) {
                Text(avatarLetter, color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = 15.sp)
            }
            Spacer(Modifier.width(10.dp))
            Column {
                Text(name, color = c.text, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                Text(subtitle, color = c.text3, fontSize = 12.sp)
            }
        }
        if (clockText != null) {
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(6.dp))
                    .background(if (isClockActive) c.raise2 else c.panel2)
                    .then(
                        if (isClockActive) Modifier.border(2.dp, c.accent, RoundedCornerShape(6.dp))
                        else Modifier
                    )
                    .padding(horizontal = 10.dp, vertical = 5.dp),
            ) {
                Text(
                    text = clockText,
                    color = if (isClockActive) c.text else c.text3,
                    fontFamily = FontFamily.Monospace,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                )
            }
        }
    }
}
