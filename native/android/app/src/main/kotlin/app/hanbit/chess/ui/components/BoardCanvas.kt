package app.hanbit.chess.ui.components

import android.graphics.Paint
import android.graphics.Typeface
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.detectDragGesturesAfterLongPress
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import app.hanbit.chess.core.BoardArrow
import app.hanbit.chess.core.PieceCache
import app.hanbit.chess.core.SquareBadge
import app.hanbit.chess.ui.theme.LocalHanbitColors
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin

/**
 * Hardware-accelerated 120Hz Jetpack Compose chess board (zero WebView).
 *
 * Features:
 * - Real vector-sharp SVG piece sets (9 bundled sets via `PieceCache` + AndroidSVG)
 * - Graceful Unicode glyph fallback for Fairy pieces (archbishop/chancellor/amazon)
 * - Arbitrary board dimensions (4x5 Microchess .. 10x8 Capablanca)
 * - Tap-to-move AND drag-and-drop with lifted pointer feedback
 * - Legal move dots & capture rings, last-move highlights, check radial glow
 * - Straight arrows & L-shaped bent knight arrows (per DESIGN.md)
 * - Move-quality corner badges (color + glyph)
 * - Crisp coordinates & board flip
 */
@Composable
fun BoardCanvas(
    fen: String,
    modifier: Modifier = Modifier,
    pieceCache: PieceCache? = null,
    pieceSet: String = "cburnett",
    files: Int = 8,
    ranks: Int = 8,
    flipped: Boolean = false,
    selectedSquare: String? = null,
    legalTargets: Set<String> = emptySet(),
    lastMove: Pair<String, String>? = null,
    checkSquare: String? = null,
    arrows: List<BoardArrow> = emptyList(),
    badges: List<SquareBadge> = emptyList(),
    showCoords: Boolean = true,
    onSquareTap: (String) -> Unit = {},
    onDragMove: (from: String, to: String) -> Unit = { _, _ -> },
) {
    val colors = LocalHanbitColors.current
    val pieces = remember(fen, files, ranks) { parseBoardPieces(fen, files, ranks) }

    var draggingFrom by remember { mutableStateOf<String?>(null) }
    var dragPos by remember { mutableStateOf<Offset?>(null) }
    // the user's own arrows, made with a long press and drag (a long press alone clears them)
    val marks = remember(fen) { mutableStateListOf<BoardArrow>() }
    var markFrom by remember { mutableStateOf<String?>(null) }
    var markTo by remember { mutableStateOf<String?>(null) }
    // the piece that just moved slides from its old square (180 ms, DESIGN.md's board motion)
    val moveAnim = remember { Animatable(1f) }
    var slidingFrom by remember { mutableStateOf<String?>(null) }
    var slidingTo by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(lastMove, fen) {
        val moved = lastMove
        if (moved == null || moved.first == moved.second) return@LaunchedEffect
        slidingFrom = moved.first
        slidingTo = moved.second
        moveAnim.snapTo(0f)
        moveAnim.animateTo(1f, tween(180))
        slidingFrom = null
        slidingTo = null
    }

    val aspect = files.toFloat() / ranks.toFloat()

    Canvas(
        modifier = modifier
            .fillMaxWidth()
            .aspectRatio(aspect)
            .pointerInput(flipped, files, ranks) {
                detectTapGestures { offset ->
                    val sq = offsetToSquare(offset, size.width.toFloat(), size.height.toFloat(), files, ranks, flipped)
                    if (sq != null) onSquareTap(sq)
                }
            }
            .pointerInput(flipped, files, ranks, fen) {
                detectDragGesturesAfterLongPress(
                    onDragStart = { offset ->
                        markFrom = offsetToSquare(offset, size.width.toFloat(), size.height.toFloat(), files, ranks, flipped)
                        markTo = markFrom
                    },
                    onDrag = { change, _ ->
                        change.consume()
                        markTo = offsetToSquare(change.position, size.width.toFloat(), size.height.toFloat(), files, ranks, flipped)
                    },
                    onDragEnd = {
                        val from = markFrom
                        val to = markTo
                        when {
                            from != null && to != null && from != to -> marks.add(BoardArrow(from, to, 0xCC8B5CF6))
                            // a long press alone takes the marks away
                            from != null && from == to -> marks.clear()
                        }
                        markFrom = null
                        markTo = null
                    },
                    onDragCancel = {
                        markFrom = null
                        markTo = null
                    },
                )
            }
            .pointerInput(flipped, files, ranks, pieces) {
                detectDragGestures(
                    onDragStart = { offset ->
                        val sq = offsetToSquare(offset, size.width.toFloat(), size.height.toFloat(), files, ranks, flipped)
                        if (sq != null && pieces.containsKey(sq)) {
                            draggingFrom = sq
                            dragPos = offset
                        }
                    },
                    onDrag = { change, _ ->
                        change.consume()
                        dragPos = change.position
                    },
                    onDragEnd = {
                        val from = draggingFrom
                        val pos = dragPos
                        if (from != null && pos != null) {
                            val to = offsetToSquare(pos, size.width.toFloat(), size.height.toFloat(), files, ranks, flipped)
                            if (to != null && to != from) {
                                onDragMove(from, to)
                            }
                        }
                        draggingFrom = null
                        dragPos = null
                    },
                    onDragCancel = {
                        draggingFrom = null
                        dragPos = null
                    },
                )
            },
    ) {
        val sqW = size.width / files
        val sqH = size.height / ranks

        // 1. Squares + highlights
        for (r in 0 until ranks) {
            for (f in 0 until files) {
                val drawX = if (flipped) (files - 1 - f) * sqW else f * sqW
                val drawY = if (flipped) r * sqH else (ranks - 1 - r) * sqH
                val isLight = (f + r) % 2 != 0
                val sqName = squareName(f, r)

                drawRect(
                    color = if (isLight) colors.sqLight else colors.sqDark,
                    topLeft = Offset(drawX, drawY),
                    size = Size(sqW + 0.5f, sqH + 0.5f),
                )

                if (lastMove != null && (sqName == lastMove.first || sqName == lastMove.second)) {
                    drawRect(
                        color = Color(0x66A78BFA),
                        topLeft = Offset(drawX, drawY),
                        size = Size(sqW, sqH),
                    )
                }

                if (sqName == selectedSquare) {
                    drawRect(
                        color = Color(0x708B5CF6),
                        topLeft = Offset(drawX, drawY),
                        size = Size(sqW, sqH),
                    )
                }

                if (sqName == checkSquare) {
                    val center = Offset(drawX + sqW / 2f, drawY + sqH / 2f)
                    drawCircle(
                        brush = Brush.radialGradient(
                            colors = listOf(Color(0xFFE35D4B), Color(0x66E35D4B), Color.Transparent),
                            center = center,
                            radius = sqW * 0.62f,
                        ),
                        center = center,
                        radius = sqW * 0.62f,
                    )
                }

                if (sqName in legalTargets) {
                    val center = Offset(drawX + sqW / 2f, drawY + sqH / 2f)
                    if (pieces.containsKey(sqName)) {
                        drawCircle(
                            color = Color(0x45000000),
                            radius = sqW * 0.43f,
                            center = center,
                            style = Stroke(width = sqW * 0.11f),
                        )
                    } else {
                        drawCircle(
                            color = Color(0x40000000),
                            radius = sqW * 0.16f,
                            center = center,
                        )
                    }
                }
            }
        }

        // 2. Coordinates
        if (showCoords) {
            val coordPaint = Paint().apply {
                isAntiAlias = true
                textSize = sqH * 0.19f
                typeface = Typeface.DEFAULT_BOLD
            }
            for (f in 0 until files) {
                val drawF = if (flipped) files - 1 - f else f
                val isLight = (f + (if (flipped) ranks - 1 else 0)) % 2 != 0
                coordPaint.color = if (isLight) colors.sqDark.toArgb() else colors.sqLight.toArgb()
                drawContext.canvas.nativeCanvas.drawText(
                    ('a' + f).toString(),
                    drawF * sqW + sqW * 0.80f,
                    size.height - sqH * 0.08f,
                    coordPaint,
                )
            }
            for (r in 0 until ranks) {
                val drawR = if (flipped) r else ranks - 1 - r
                val isLight = ((if (flipped) files - 1 else 0) + r) % 2 != 0
                coordPaint.color = if (isLight) colors.sqDark.toArgb() else colors.sqLight.toArgb()
                drawContext.canvas.nativeCanvas.drawText(
                    (r + 1).toString(),
                    sqW * 0.06f,
                    drawR * sqH + sqH * 0.23f,
                    coordPaint,
                )
            }
        }

        // 3. Pieces: vector-sharp SVG sprites via PieceCache, with Unicode fallback for fairy pieces
        val piecePaint = Paint().apply {
            isAntiAlias = true
            textAlign = Paint.Align.CENTER
            textSize = sqH * 0.78f
        }
        val outlinePaint = Paint(piecePaint).apply {
            style = Paint.Style.STROKE
            strokeWidth = sqH * 0.03f
        }
        val spriteSize = sqW.coerceAtMost(sqH).roundToInt().coerceAtLeast(24)

        for ((sq, ch) in pieces) {
            if (sq == draggingFrom || sq == slidingTo) continue
            val center = squareCenter(sq, sqW, sqH, files, ranks, flipped) ?: continue
            drawPiece(pieceCache, pieceSet, ch, center, spriteSize, piecePaint, outlinePaint, sqH)
        }

        // the sliding piece, between its two squares
        val from = slidingFrom
        val to = slidingTo
        if (from != null && to != null) {
            val fromCenter = squareCenter(from, sqW, sqH, files, ranks, flipped)
            val toCenter = squareCenter(to, sqW, sqH, files, ranks, flipped)
            val moving = pieces[to] ?: pieces[from]
            if (fromCenter != null && toCenter != null && moving != null) {
                val progress = moveAnim.value
                val position = Offset(
                    fromCenter.x + (toCenter.x - fromCenter.x) * progress,
                    fromCenter.y + (toCenter.y - fromCenter.y) * progress,
                )
                drawPiece(pieceCache, pieceSet, moving, position, spriteSize, piecePaint, outlinePaint, sqH)
            }
        }

        // the user's marks, under the engine's arrows
        val allMarks = buildList {
            addAll(marks)
            if (markFrom != null && markTo != null && markFrom != markTo) add(BoardArrow(markFrom!!, markTo!!, 0xCC8B5CF6))
        }
        for (mark in allMarks) {
            val fromC = squareCenter(mark.from, sqW, sqH, files, ranks, flipped) ?: continue
            val toC = squareCenter(mark.to, sqW, sqH, files, ranks, flipped) ?: continue
            val color = Color(mark.colorHex)
            drawLine(color = color, start = fromC, end = toC, strokeWidth = sqW * 0.12f, cap = StrokeCap.Round)
            drawArrowHead(fromC, toC, sqW * 0.24f, color)
        }

        // 4. Arrows (including L-shaped bent knight arrows per DESIGN.md)
        for (arrow in arrows) {
            val fromC = squareCenter(arrow.from, sqW, sqH, files, ranks, flipped) ?: continue
            val toC = squareCenter(arrow.to, sqW, sqH, files, ranks, flipped) ?: continue
            val (ff, fr) = parseSquareCoords(arrow.from) ?: continue
            val (tf, tr) = parseSquareCoords(arrow.to) ?: continue
            val isKnight = (abs(ff - tf) == 2 && abs(fr - tr) == 1) || (abs(ff - tf) == 1 && abs(fr - tr) == 2)
            val color = Color(arrow.colorHex)
            val stroke = sqW * 0.14f
            if (isKnight) {
                val bend = if (abs(fr - tr) == 2) Offset(fromC.x, toC.y) else Offset(toC.x, fromC.y)
                val path = Path().apply {
                    moveTo(fromC.x, fromC.y)
                    lineTo(bend.x, bend.y)
                    lineTo(toC.x, toC.y)
                }
                drawPath(path, color = color, style = Stroke(width = stroke, cap = StrokeCap.Round, join = StrokeJoin.Round))
                drawArrowHead(bend, toC, sqW * 0.28f, color)
            } else {
                drawLine(color = color, start = fromC, end = toC, strokeWidth = stroke, cap = StrokeCap.Round)
                drawArrowHead(fromC, toC, sqW * 0.28f, color)
            }
        }

        // 5. Move-quality corner badges
        for (badge in badges) {
            val center = squareCenter(badge.square, sqW, sqH, files, ranks, flipped) ?: continue
            val badgeCenter = Offset(center.x + sqW * 0.34f, center.y - sqH * 0.34f)
            val r = sqW * 0.18f
            drawCircle(color = Color(badge.quality.colorHex), radius = r, center = badgeCenter)
            drawCircle(color = Color.White, radius = r, center = badgeCenter, style = Stroke(width = 2f))
            val bp = Paint().apply {
                isAntiAlias = true
                textAlign = Paint.Align.CENTER
                textSize = r * 1.15f
                color = android.graphics.Color.WHITE
                typeface = Typeface.DEFAULT_BOLD
            }
            drawContext.canvas.nativeCanvas.drawText(
                badge.quality.symbol,
                badgeCenter.x,
                badgeCenter.y + r * 0.4f,
                bp,
            )
        }

        // 6. Active dragged piece rendered enlarged above finger
        val df = draggingFrom
        val dp = dragPos
        if (df != null && dp != null) {
            val ch = pieces[df]
            if (ch != null) {
                val liftSize = (spriteSize * 1.18f).roundToInt()
                drawPiece(pieceCache, pieceSet, ch, Offset(dp.x, dp.y - sqH * 0.22f), liftSize, piecePaint, outlinePaint, sqH * 1.12f)
            }
        }
    }
}

private fun DrawScope.drawPiece(
    pieceCache: PieceCache?,
    pieceSet: String,
    ch: Char,
    center: Offset,
    spriteSizePx: Int,
    fillPaint: Paint,
    outlinePaint: Paint,
    fallbackSizePx: Float,
) {
    val bmp = pieceCache?.get(pieceSet, ch, spriteSizePx)
    if (bmp != null) {
        val half = spriteSizePx / 2f
        drawImage(
            image = bmp,
            dstOffset = IntOffset((center.x - half).roundToInt(), (center.y - half).roundToInt()),
            dstSize = IntSize(spriteSizePx, spriteSizePx),
        )
    } else {
        val isWhite = ch.isUpperCase()
        val glyph = pieceUnicode(ch)
        fillPaint.textSize = fallbackSizePx * 0.78f
        outlinePaint.textSize = fillPaint.textSize
        fillPaint.color = if (isWhite) android.graphics.Color.WHITE else 0xFF1F1D1B.toInt()
        outlinePaint.color = if (isWhite) 0xFF262421.toInt() else 0xFFEEEED2.toInt()
        val baseline = center.y + fallbackSizePx * 0.27f
        drawContext.canvas.nativeCanvas.drawText(glyph, center.x, baseline, outlinePaint)
        drawContext.canvas.nativeCanvas.drawText(glyph, center.x, baseline, fillPaint)
    }
}

private fun DrawScope.drawArrowHead(from: Offset, to: Offset, size: Float, color: Color) {
    val angle = atan2(to.y - from.y, to.x - from.x)
    val p1 = Offset(to.x - size * cos(angle - 0.55f), to.y - size * sin(angle - 0.55f))
    val p2 = Offset(to.x - size * cos(angle + 0.55f), to.y - size * sin(angle + 0.55f))
    val head = Path().apply {
        moveTo(to.x, to.y)
        lineTo(p1.x, p1.y)
        lineTo(p2.x, p2.y)
        close()
    }
    drawPath(head, color = color)
}

private fun pieceUnicode(ch: Char): String = when (ch.lowercaseChar()) {
    'k' -> "♚"
    'q' -> "♛"
    'r' -> "♜"
    'b' -> "♝"
    'n' -> "♞"
    'p' -> "♟"
    'a' -> "♛"
    'c' -> "♜"
    'm' -> "♚"
    else -> ch.toString()
}

private fun parseBoardPieces(fen: String, files: Int, ranks: Int): Map<String, Char> {
    val boardPart = fen.trim().split(' ').firstOrNull() ?: return emptyMap()
    val rankRows = boardPart.split('/')
    val out = mutableMapOf<String, Char>()
    for ((ri, row) in rankRows.withIndex()) {
        val r = ranks - 1 - ri
        if (r < 0) break
        var f = 0
        var i = 0
        while (i < row.length && f < files) {
            val c = row[i]
            if (c.isDigit()) {
                var num = c.digitToInt()
                if (i + 1 < row.length && row[i + 1].isDigit()) {
                    num = num * 10 + row[i + 1].digitToInt()
                    i++
                }
                f += num
            } else {
                out[squareName(f, r)] = c
                f++
            }
            i++
        }
    }
    return out
}

private fun squareName(file: Int, rank: Int): String = "${'a' + file}${rank + 1}"

private fun parseSquareCoords(sq: String): Pair<Int, Int>? {
    if (sq.length < 2) return null
    val f = sq[0] - 'a'
    val r = sq.substring(1).toIntOrNull()?.minus(1) ?: return null
    return f to r
}

private fun squareCenter(sq: String, sqW: Float, sqH: Float, files: Int, ranks: Int, flipped: Boolean): Offset? {
    val (f, r) = parseSquareCoords(sq) ?: return null
    if (f !in 0 until files || r !in 0 until ranks) return null
    val drawF = if (flipped) files - 1 - f else f
    val drawR = if (flipped) r else ranks - 1 - r
    return Offset((drawF + 0.5f) * sqW, (drawR + 0.5f) * sqH)
}

private fun offsetToSquare(offset: Offset, width: Float, height: Float, files: Int, ranks: Int, flipped: Boolean): String? {
    if (offset.x < 0 || offset.y < 0 || offset.x >= width || offset.y >= height) return null
    val df = (offset.x / (width / files)).toInt().coerceIn(0, files - 1)
    val dr = (offset.y / (height / ranks)).toInt().coerceIn(0, ranks - 1)
    val f = if (flipped) files - 1 - df else df
    val r = if (flipped) dr else ranks - 1 - dr
    return squareName(f, r)
}
