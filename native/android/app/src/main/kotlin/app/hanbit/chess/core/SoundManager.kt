package app.hanbit.chess.core

import android.content.Context
import android.media.AudioAttributes
import android.media.SoundPool
import java.util.concurrent.ConcurrentHashMap

enum class SoundEvent(val file: String) {
    MOVE("move"),
    CAPTURE("capture"),
    CASTLE("castle"),
    CHECK("check"),
    PROMOTE("promote"),
    START("start"),
    END("end"),
    WIN("win"),
    LOSE("lose"),
    DRAW("draw"),
    CORRECT("correct"),
    WRONG("wrong"),
    LOWTIME("lowtime"),
}

/**
 * Zero-latency native Android `SoundPool` audio manager loading MP3 packs
 * straight from `assets/sounds/<pack>/<event>.mp3` (`wood`, `piano`, `futuristic`, `nes`).
 */
class SoundManager(private val context: Context) {
    private val pool: SoundPool = SoundPool.Builder()
        .setMaxStreams(6)
        .setAudioAttributes(
            AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_GAME)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build()
        )
        .build()

    private val loaded = ConcurrentHashMap<String, Int>()

    @Volatile
    private var currentPack: String = "wood"

    fun loadPack(pack: String) {
        if (pack == currentPack && loaded.keys.any { it.startsWith("$pack/") }) return
        currentPack = pack
        SoundEvent.entries.forEach { ev ->
            val key = "$pack/${ev.file}"
            if (loaded.containsKey(key)) return@forEach
            runCatching {
                context.assets.openFd("sounds/$pack/${ev.file}.mp3").use { afd ->
                    val id = pool.load(afd, 1)
                    if (id != 0) loaded[key] = id
                }
            }
        }
    }

    fun play(event: SoundEvent, pack: String, enabled: Boolean, volume: Float = 0.85f) {
        if (!enabled) return
        val key = "$pack/${event.file}"
        val id = loaded[key]
        if (id != null) {
            pool.play(id, volume, volume, 1, 0, 1.0f)
        } else {
            loadPack(pack)
            loaded[key]?.let { pool.play(it, volume, volume, 1, 0, 1.0f) }
        }
    }

    fun release() {
        pool.release()
        loaded.clear()
    }
}
