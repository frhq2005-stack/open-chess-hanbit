package app.hanbit.chess.core

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.util.LruCache
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import com.caverock.androidsvg.SVG

/**
 * Vector-sharp SVG piece renderer with an LRU Bitmap cache keyed by
 * `(pieceSet, pieceCode, sizePx)`.
 *
 * Loads any of the 9 bundled sets (`cburnett`, `staunty`, `fresca`, `tatiana`,
 * `maestro`, `california`, `cardinal`, `chessnut`, `gioco`) from APK assets and
 * caches rasterized `ImageBitmap`s so `BoardCanvas` stays silky at 120Hz.
 */
class PieceCache(private val context: Context) {
    private val svgCache = LruCache<String, SVG>(120)
    private val bitmapCache = LruCache<String, ImageBitmap>(180)

    private fun assetKeyFor(ch: Char): String? {
        val color = if (ch.isUpperCase()) "w" else "b"
        val kind = when (ch.lowercaseChar()) {
            'p' -> "P"
            'n' -> "N"
            'b' -> "B"
            'r' -> "R"
            'q' -> "Q"
            'k' -> "K"
            else -> return null
        }
        return "$color$kind"
    }

    fun get(pieceSet: String, ch: Char, sizePx: Int): ImageBitmap? {
        val code = assetKeyFor(ch) ?: return null
        val safeSize = sizePx.coerceIn(24, 320)
        // Quantize size to multiples of 8px so minor layout jitter reuses cache entries.
        val bucketSize = ((safeSize + 7) / 8) * 8
        val bmpKey = "$pieceSet/$code@$bucketSize"
        bitmapCache.get(bmpKey)?.let { return it }

        val svgKey = "$pieceSet/$code"
        val svg = svgCache.get(svgKey) ?: runCatching {
            context.assets.open("pieces/$pieceSet/$code.svg").use { input ->
                SVG.getFromInputStream(input)
            }
        }.getOrNull()?.also { svgCache.put(svgKey, it) } ?: return null

        return runCatching {
            svg.setDocumentWidth(bucketSize.toFloat())
            svg.setDocumentHeight(bucketSize.toFloat())
            val bmp = Bitmap.createBitmap(bucketSize, bucketSize, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(bmp)
            svg.renderToCanvas(canvas)
            bmp.asImageBitmap().also { bitmapCache.put(bmpKey, it) }
        }.getOrNull()
    }

    fun clear() {
        bitmapCache.evictAll()
    }
}
