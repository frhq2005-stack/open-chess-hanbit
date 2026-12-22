package app.hanbit.chess.core

import android.content.Context
import android.os.BatteryManager
import android.os.Build
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.channelFlow
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.withContext
import java.io.BufferedReader
import java.io.BufferedWriter
import java.io.File
import java.io.InputStreamReader
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicLong

data class HanbitPrefState(
    val themeMode: AppThemeMode = AppThemeMode.DARK,
    val highContrast: Boolean = false,
    val boardTheme: BoardTheme = BoardTheme.GREEN,
    val pieceSet: String = "cburnett",
    val soundPack: String = "wood",
    val showCoords: Boolean = true,
    val autoQueen: Boolean = false,
    val engineMode: EngineMode = EngineMode.AUTO,
    val threads: Int = 2,
    val hashMb: Int = 64,
    val hapticsEnabled: Boolean = true,
    val soundsEnabled: Boolean = true,
    val language: String = "en",
    val syzygyPath: String = "",
)

class HanbitPreferences(context: Context) {
    private val sp = context.getSharedPreferences("hanbit_prefs", Context.MODE_PRIVATE)
    private val _state = MutableStateFlow(load())
    val state: StateFlow<HanbitPrefState> = _state.asStateFlow()

    private fun load(): HanbitPrefState = HanbitPrefState(
        themeMode = AppThemeMode.entries.firstOrNull { it.id == sp.getString("theme", "dark") } ?: AppThemeMode.DARK,
        highContrast = sp.getBoolean("contrast", false),
        boardTheme = BoardTheme.entries.firstOrNull { it.id == sp.getString("board", "green") } ?: BoardTheme.GREEN,
        pieceSet = sp.getString("piece_set", "cburnett") ?: "cburnett",
        soundPack = sp.getString("sound_pack", "wood") ?: "wood",
        showCoords = sp.getBoolean("show_coords", true),
        autoQueen = sp.getBoolean("auto_queen", false),
        engineMode = EngineMode.entries.firstOrNull { it.id == sp.getString("engine_mode", "auto") } ?: EngineMode.AUTO,
        threads = sp.getInt("threads", 2).coerceIn(1, 8),
        hashMb = sp.getInt("hash_mb", 64).coerceIn(16, 512),
        hapticsEnabled = sp.getBoolean("haptics", true),
        soundsEnabled = sp.getBoolean("sounds", true),
        language = sp.getString("lang", "en") ?: "en",
        syzygyPath = sp.getString("syzygy_path", "") ?: "",
    )

    fun update(transform: (HanbitPrefState) -> HanbitPrefState) {
        val next = transform(_state.value)
        _state.value = next
        sp.edit()
            .putString("theme", next.themeMode.id)
            .putBoolean("contrast", next.highContrast)
            .putString("board", next.boardTheme.id)
            .putString("piece_set", next.pieceSet)
            .putString("sound_pack", next.soundPack)
            .putBoolean("show_coords", next.showCoords)
            .putBoolean("auto_queen", next.autoQueen)
            .putString("engine_mode", next.engineMode.id)
            .putInt("threads", next.threads)
            .putInt("hash_mb", next.hashMb)
            .putBoolean("haptics", next.hapticsEnabled)
            .putBoolean("sounds", next.soundsEnabled)
            .putString("lang", next.language)
            .putString("syzygy_path", next.syzygyPath)
            .apply()
    }
}

data class EngineAvailability(
    val kind: EngineKind,
    val installed: Boolean,
    val binaryPath: String?,
    val sizeBytes: Long,
    val nnueReady: Boolean,
    val nnuePath: String?,
)

/**
 * Manages native ARM64 UCI executables (`libstockfish.so`, `libreckless.so`,
 * `libfairy_stockfish.so`) packaged inside `nativeLibraryDir` (Android 10+ W^X safe),
 * plus hybrid on-device NNUE downloading with SHA-256 verification.
 */
class EngineService(
    private val context: Context,
    private val prefs: HanbitPreferences,
) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val sessions = ConcurrentHashMap<EngineKind, UciSession>()
    private val nnueDir: File = File(context.filesDir, "nnue").apply { mkdirs() }

    private fun binaryFile(kind: EngineKind): File =
        File(context.applicationInfo.nativeLibraryDir, kind.libName)

    fun availability(): List<EngineAvailability> = EngineKind.entries.map { kind ->
        val bin = binaryFile(kind)
        val nnueFile = when (kind) {
            EngineKind.STOCKFISH -> File(nnueDir, "nn-1a298aa575a0.nnue")
            EngineKind.RECKLESS -> File(nnueDir, "reckless-latest.nnue")
            EngineKind.FAIRY -> null
        }
        // Large pre-baked Stockfish binaries (~97 MB) already contain embedded NNUE weights.
        val embeddedNnue = kind == EngineKind.STOCKFISH && bin.exists() && bin.length() > 30_000_000L
        EngineAvailability(
            kind = kind,
            installed = bin.exists() && bin.canExecute(),
            binaryPath = bin.takeIf { it.exists() }?.absolutePath,
            sizeBytes = if (bin.exists()) bin.length() else 0L,
            nnueReady = embeddedNnue || (nnueFile?.exists() == true && nnueFile.length() > 0L),
            nnuePath = nnueFile?.takeIf { it.exists() }?.absolutePath,
        )
    }

    fun isAvailable(kind: EngineKind): Boolean = binaryFile(kind).let { it.exists() && it.canExecute() }

    fun activeEnginesFor(fen: String, variant: String = "", eloLimit: Int = 0): List<EngineKind> {
        val mode = prefs.state.value.engineMode
        return HanbitNative.routeEngines(
            fen = fen,
            variant = variant,
            eloLimit = eloLimit,
            hasSf = isAvailable(EngineKind.STOCKFISH),
            hasRk = isAvailable(EngineKind.RECKLESS),
            hasFairy = isAvailable(EngineKind.FAIRY),
            mode = mode,
        )
    }

    private fun effectiveBudget(dual: Boolean): Pair<Int, Int> {
        val p = prefs.state.value
        val pm = context.getSystemService(Context.POWER_SERVICE) as? PowerManager
        val bm = context.getSystemService(Context.BATTERY_SERVICE) as? BatteryManager
        val lowPower = pm?.isPowerSaveMode == true || (bm?.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY) ?: 100) <= 15
        val t = if (lowPower) 1 else if (dual) (p.threads / 2).coerceAtLeast(1) else p.threads
        val h = if (dual) (p.hashMb / 2).coerceAtLeast(16) else p.hashMb
        return t to h
    }

    private fun getOrCreateSession(kind: EngineKind, threads: Int, hashMb: Int): UciSession? {
        val bin = binaryFile(kind)
        if (!bin.exists()) return null
        return sessions.getOrPut(kind) {
            UciSession(kind, bin, threads, hashMb, prefs.state.value.syzygyPath.ifBlank { null })
        }
    }

    /** Stream MultiPV lines from a single native engine (Stockfish, Reckless, or Fairy). */
    fun analyzeStream(
        kind: EngineKind,
        fen: String,
        depth: Int = 18,
        multipv: Int = 3,
        eloLimit: Int? = null,
        variant: String? = null,
    ): Flow<PvLine> = channelFlow {
        val (threads, hashMb) = effectiveBudget(dual = false)
        val session = getOrCreateSession(kind, threads, hashMb) ?: return@channelFlow
        session.search(fen, depth, multipv, eloLimit, variant) { line ->
            trySend(line)
        }
        // the UCI read loop blocks: it must never run on the thread that collects the lines
    }.flowOn(Dispatchers.IO)

    /**
     * Run Stockfish & Reckless concurrently for Dual-Engine Consensus analysis.
     * Both ~3800+ NNUE engines evaluate the same position in parallel and merge
     * via Rust `HanbitNative.dualConsensus`.
     */
    suspend fun analyzeDualConsensus(
        fen: String,
        depth: Int = 16,
    ): DualConsensus? = withContext(Dispatchers.IO) {
        val (threads, hashMb) = effectiveBudget(dual = true)
        val sfSession = getOrCreateSession(EngineKind.STOCKFISH, threads, hashMb)
        val rkSession = getOrCreateSession(EngineKind.RECKLESS, threads, hashMb)
        if (sfSession == null || rkSession == null) return@withContext null

        coroutineScope {
            val sfDef = async {
                var best: PvLine? = null
                sfSession.search(fen, depth, 1, null, null) { line ->
                    if (line.multipv == 1) best = line
                }
                best
            }
            val rkDef = async {
                var best: PvLine? = null
                rkSession.search(fen, depth, 1, null, null) { line ->
                    if (line.multipv == 1) best = line
                }
                best
            }
            val sf = sfDef.await() ?: return@coroutineScope null
            val rk = rkDef.await() ?: return@coroutineScope null
            HanbitNative.dualConsensus(sf, rk)
        }
    }

    /** Download & optionally SHA-256 verify an NNUE file once to app-private storage. */
    suspend fun downloadNnue(
        url: String,
        filename: String,
        expectedSha256: String,
        onProgress: (Int) -> Unit,
    ): Result<File> = withContext(Dispatchers.IO) {
        runCatching {
            val tmp = File(nnueDir, "$filename.part")
            val dest = File(nnueDir, filename)
            val conn = (URL(url).openConnection() as HttpURLConnection).apply {
                connectTimeout = 15_000
                readTimeout = 30_000
            }
            conn.connect()
            val total = conn.contentLengthLong
            val digest = MessageDigest.getInstance("SHA-256")
            var downloaded = 0L
            conn.inputStream.use { input ->
                tmp.outputStream().use { output ->
                    val buf = ByteArray(16 * 1024)
                    while (true) {
                        val n = input.read(buf)
                        if (n <= 0) break
                        output.write(buf, 0, n)
                        digest.update(buf, 0, n)
                        downloaded += n
                        if (total > 0) {
                            onProgress(((downloaded * 100) / total).toInt().coerceIn(0, 100))
                        }
                    }
                }
            }
            if (expectedSha256.isNotBlank()) {
                val actual = digest.digest().joinToString("") { "%02x".format(it) }
                if (!actual.equals(expectedSha256, ignoreCase = true)) {
                    tmp.delete()
                    error("SHA-256 mismatch: expected $expectedSha256, got $actual")
                }
            }
            if (!tmp.renameTo(dest)) {
                tmp.copyTo(dest, overwrite = true)
                tmp.delete()
            }
            dest
        }
    }

    fun stopAll() {
        sessions.values.forEach { it.stop() }
    }

    fun shutdownAll() {
        sessions.values.forEach { it.shutdown() }
        sessions.clear()
    }
}

private class UciSession(
    private val kind: EngineKind,
    private val binary: File,
    private val threads: Int,
    private val hashMb: Int,
    private val syzygyPath: String?,
) {
    private var process: Process? = null
    private var writer: BufferedWriter? = null
    private var reader: BufferedReader? = null
    private val gen = AtomicLong(0)
    private val lock = Any()

    private fun ensureStarted() {
        if (process != null) return
        val proc = ProcessBuilder(binary.absolutePath)
            .redirectErrorStream(false)
            .start()
        val w = BufferedWriter(OutputStreamWriter(proc.outputStream))
        val r = BufferedReader(InputStreamReader(proc.inputStream))
        process = proc
        writer = w
        reader = r

        send("uci")
        while (true) {
            val line = r.readLine() ?: break
            if (line.trim() == "uciok") break
        }
        send("setoption name Threads value $threads")
        send("setoption name Hash value $hashMb")
        if (kind == EngineKind.STOCKFISH || kind == EngineKind.RECKLESS) {
            send("setoption name UCI_ShowWDL value true")
            syzygyPath?.let { send("setoption name SyzygyPath value $it") }
        }
        send("isready")
        while (true) {
            val line = r.readLine() ?: break
            if (line.trim() == "readyok") break
        }
    }

    private fun send(cmd: String) {
        writer?.let {
            it.write(cmd)
            it.newLine()
            it.flush()
        }
    }

    fun search(
        fen: String,
        depth: Int,
        multipv: Int,
        eloLimit: Int?,
        variant: String?,
        onLine: (PvLine) -> Unit,
    ) {
        val myGen = gen.incrementAndGet()
        synchronized(lock) {
            runCatching {
                ensureStarted()
                send("setoption name MultiPV value ${multipv.coerceAtLeast(1)}")
                if (kind == EngineKind.FAIRY && !variant.isNullOrBlank()) {
                    send("setoption name UCI_Variant value $variant")
                }
                if (kind == EngineKind.STOCKFISH) {
                    if (eloLimit != null) {
                        send("setoption name UCI_LimitStrength value true")
                        send("setoption name UCI_Elo value ${eloLimit.coerceIn(1320, 3190)}")
                    } else {
                        send("setoption name UCI_LimitStrength value false")
                    }
                }
                send("position fen $fen")
                send("go depth ${depth.coerceAtLeast(1)}")
                val whiteToMove = fen.split(' ').getOrNull(1) != "b"
                val r = reader ?: return
                while (true) {
                    val line = r.readLine() ?: break
                    if (gen.get() != myGen) {
                        send("stop")
                    }
                    if (line.startsWith("bestmove")) break
                    parseUciInfo(line, whiteToMove, kind)?.let(onLine)
                }
            }
        }
    }

    fun stop() {
        gen.incrementAndGet()
        runCatching { send("stop") }
    }

    fun shutdown() {
        stop()
        runCatching {
            send("quit")
            process?.destroy()
        }
        process = null
        writer = null
        reader = null
    }
}

private fun parseUciInfo(line: String, whiteToMove: Boolean, kind: EngineKind): PvLine? {
    if (!line.startsWith("info") || !line.contains(" pv ")) return null
    val tok = line.split(' ').filter { it.isNotEmpty() }
    if (tok.contains("lowerbound") || tok.contains("upperbound")) return null
    fun valueAfter(key: String): String? {
        val idx = tok.indexOf(key)
        return if (idx >= 0 && idx + 1 < tok.size) tok[idx + 1] else null
    }
    val depth = valueAfter("depth")?.toIntOrNull() ?: return null
    val multipv = valueAfter("multipv")?.toIntOrNull() ?: 1
    val sIdx = tok.indexOf("score")
    if (sIdx < 0 || sIdx + 2 >= tok.size) return null
    val sign = if (whiteToMove) 1 else -1
    val score = when (tok[sIdx + 1]) {
        "cp" -> Score(cp = tok[sIdx + 2].toIntOrNull()?.times(sign) ?: return null)
        "mate" -> Score(mate = tok[sIdx + 2].toIntOrNull()?.times(sign) ?: return null)
        else -> return null
    }
    val pvIdx = tok.indexOf("pv")
    val pv = tok.subList(pvIdx + 1, tok.size)
    val nps = valueAfter("nps")?.toLongOrNull()
    return PvLine(multipv = multipv, depth = depth, score = score, pv = pv, nps = nps, engine = kind)
}

object HanbitHaptics {
    private fun vibrator(context: Context): Vibrator? =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            (context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager)?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        }

    fun move(context: Context, enabled: Boolean) {
        if (!enabled) return
        vibrator(context)?.vibrate(VibrationEffect.createOneShot(12, 70))
    }

    fun capture(context: Context, enabled: Boolean) {
        if (!enabled) return
        vibrator(context)?.vibrate(VibrationEffect.createOneShot(22, 160))
    }

    fun check(context: Context, enabled: Boolean) {
        if (!enabled) return
        vibrator(context)?.vibrate(VibrationEffect.createWaveform(longArrayOf(0, 20, 35, 25), intArrayOf(0, 180, 0, 220), -1))
    }
}
