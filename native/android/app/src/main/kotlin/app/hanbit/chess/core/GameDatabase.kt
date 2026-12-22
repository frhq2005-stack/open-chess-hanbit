package app.hanbit.chess.core

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper

data class SavedGameRecord(
    val id: Long = 0,
    val white: String,
    val black: String,
    val result: String,
    val pgn: String,
    val startFen: String,
    val movesUci: String,
    val movesSan: String,
    val variant: String,
    val engineUsed: String,
    val whiteAccuracy: Double?,
    val blackAccuracy: Double?,
    val timestampMs: Long,
)

data class WeaknessRecord(
    val category: String,
    val mistakes: Int,
    val blunders: Int,
    val misses: Int,
)

/**
 * Native SQLite WAL persistence (zero KSP/annotation-processor fragility).
 *
 * Stores played/imported games, puzzle & league Elo history, lesson completion,
 * aggregated weakness stats, and a Supabase LWW sync outbox compatible with
 * `supabase/migrations/0001..0003`.
 */
class GameDatabase(context: Context) : SQLiteOpenHelper(context, "hanbit_chess.db", null, 2) {

    override fun onConfigure(db: SQLiteDatabase) {
        super.onConfigure(db)
        db.enableWriteAheadLogging()
    }

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """
            CREATE TABLE games (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                white TEXT NOT NULL,
                black TEXT NOT NULL,
                result TEXT NOT NULL,
                pgn TEXT NOT NULL,
                start_fen TEXT NOT NULL,
                moves_uci TEXT NOT NULL,
                moves_san TEXT NOT NULL,
                variant TEXT NOT NULL DEFAULT '',
                engine_used TEXT NOT NULL DEFAULT 'stockfish',
                white_accuracy REAL,
                black_accuracy REAL,
                timestamp_ms INTEGER NOT NULL
            )
            """.trimIndent()
        )
        db.execSQL(
            """
            CREATE TABLE progress (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                updated_at_ms INTEGER NOT NULL
            )
            """.trimIndent()
        )
        db.execSQL(
            """
            CREATE TABLE rating_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                kind TEXT NOT NULL,
                rating REAL NOT NULL,
                timestamp_ms INTEGER NOT NULL
            )
            """.trimIndent()
        )
        db.execSQL(
            """
            CREATE TABLE weaknesses (
                category TEXT PRIMARY KEY,
                mistakes INTEGER NOT NULL DEFAULT 0,
                blunders INTEGER NOT NULL DEFAULT 0,
                misses INTEGER NOT NULL DEFAULT 0
            )
            """.trimIndent()
        )
        db.execSQL(
            """
            CREATE TABLE backup_rows (
                tbl TEXT NOT NULL,
                id TEXT NOT NULL,
                json TEXT NOT NULL,
                PRIMARY KEY(tbl, id)
            )
            """.trimIndent()
        )
        db.execSQL(
            """
            CREATE TABLE sync_outbox (
                id TEXT PRIMARY KEY,
                kind TEXT NOT NULL,
                updated_at_ms INTEGER NOT NULL,
                seq INTEGER NOT NULL,
                deleted INTEGER NOT NULL DEFAULT 0,
                payload_json TEXT NOT NULL
            )
            """.trimIndent()
        )
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        // v2: the old app's backup, kept row for row (additive only)
        if (oldVersion < 2) {
            db.execSQL("CREATE TABLE IF NOT EXISTS backup_rows (tbl TEXT NOT NULL, id TEXT NOT NULL, json TEXT NOT NULL, PRIMARY KEY(tbl, id))")
        }
    }

    fun saveGame(game: SavedGameRecord): Long {
        val cv = ContentValues().apply {
            put("white", game.white)
            put("black", game.black)
            put("result", game.result)
            put("pgn", game.pgn)
            put("start_fen", game.startFen)
            put("moves_uci", game.movesUci)
            put("moves_san", game.movesSan)
            put("variant", game.variant)
            put("engine_used", game.engineUsed)
            if (game.whiteAccuracy != null) put("white_accuracy", game.whiteAccuracy)
            if (game.blackAccuracy != null) put("black_accuracy", game.blackAccuracy)
            put("timestamp_ms", game.timestampMs)
        }
        return writableDatabase.insert("games", null, cv)
    }

    fun updateGameAccuracy(gameId: Long, whiteAcc: Double, blackAcc: Double) {
        val cv = ContentValues().apply {
            put("white_accuracy", whiteAcc)
            put("black_accuracy", blackAcc)
        }
        writableDatabase.update("games", cv, "id = ?", arrayOf(gameId.toString()))
    }

    fun listGames(limit: Int = 50): List<SavedGameRecord> {
        val out = mutableListOf<SavedGameRecord>()
        readableDatabase.rawQuery(
            "SELECT id, white, black, result, pgn, start_fen, moves_uci, moves_san, variant, engine_used, white_accuracy, black_accuracy, timestamp_ms FROM games ORDER BY timestamp_ms DESC LIMIT ?",
            arrayOf(limit.toString()),
        ).use { c ->
            while (c.moveToNext()) {
                out.add(
                    SavedGameRecord(
                        id = c.getLong(0),
                        white = c.getString(1),
                        black = c.getString(2),
                        result = c.getString(3),
                        pgn = c.getString(4),
                        startFen = c.getString(5),
                        movesUci = c.getString(6),
                        movesSan = c.getString(7),
                        variant = c.getString(8),
                        engineUsed = c.getString(9),
                        whiteAccuracy = if (c.isNull(10)) null else c.getDouble(10),
                        blackAccuracy = if (c.isNull(11)) null else c.getDouble(11),
                        timestampMs = c.getLong(12),
                    )
                )
            }
        }
        return out
    }

    fun setProgress(key: String, value: String) {
        val cv = ContentValues().apply {
            put("key", key)
            put("value", value)
            put("updated_at_ms", System.currentTimeMillis())
        }
        writableDatabase.insertWithOnConflict("progress", null, cv, SQLiteDatabase.CONFLICT_REPLACE)
    }

    fun getProgress(key: String, default: String = ""): String {
        readableDatabase.rawQuery("SELECT value FROM progress WHERE key = ?", arrayOf(key)).use { c ->
            return if (c.moveToFirst()) c.getString(0) else default
        }
    }

    fun completedLessonIds(): Set<String> {
        val out = mutableSetOf<String>()
        readableDatabase.rawQuery("SELECT key FROM progress WHERE key LIKE 'lesson:%' AND value = 'done'", null).use { c ->
            while (c.moveToNext()) out.add(c.getString(0).removePrefix("lesson:"))
        }
        return out
    }

    fun markLessonDone(lessonId: String) = setProgress("lesson:$lessonId", "done")

    fun recordRating(kind: String, rating: Double) {
        val cv = ContentValues().apply {
            put("kind", kind)
            put("rating", rating)
            put("timestamp_ms", System.currentTimeMillis())
        }
        writableDatabase.insert("rating_history", null, cv)
        setProgress("rating:$kind", rating.toInt().toString())
    }

    fun currentRating(kind: String, default: Int): Int =
        getProgress("rating:$kind", default.toString()).toIntOrNull() ?: default

    fun recordWeakness(category: String, quality: MoveQuality) {
        val m = if (quality == MoveQuality.MISTAKE) 1 else 0
        val b = if (quality == MoveQuality.BLUNDER) 1 else 0
        val ms = if (quality == MoveQuality.MISS) 1 else 0
        if (m + b + ms == 0) return
        writableDatabase.execSQL(
            """
            INSERT INTO weaknesses(category, mistakes, blunders, misses)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(category) DO UPDATE SET
                mistakes = mistakes + excluded.mistakes,
                blunders = blunders + excluded.blunders,
                misses = misses + excluded.misses
            """.trimIndent(),
            arrayOf(category, m, b, ms),
        )
    }

    fun listWeaknesses(): List<WeaknessRecord> {
        val out = mutableListOf<WeaknessRecord>()
        readableDatabase.rawQuery(
            "SELECT category, mistakes, blunders, misses FROM weaknesses ORDER BY (blunders * 3 + misses * 2 + mistakes) DESC LIMIT 20",
            null,
        ).use { c ->
            while (c.moveToNext()) {
                out.add(WeaknessRecord(c.getString(0), c.getInt(1), c.getInt(2), c.getInt(3)))
            }
        }
        return out
    }

    /** What one backup import wrote, for the screen to report. */
    data class BackupReport(val rows: Map<String, Int>, val games: Int, val lessons: Int, val settings: Boolean)

    /**
     * Imports the old app's backup: every row is kept verbatim in backup_rows (so nothing is
     * lost and the counts can be checked), its games appear in the games list, and its
     * progress reaches the app's own tables. One-way: the backup is only read.
     */
    fun importBackup(backup: ImportedBackup): BackupReport {
        val db = writableDatabase
        db.beginTransaction()
        try {
            val rows = mutableMapOf<String, Int>()
            for ((table, list) in backup.tables) {
                for (row in list) {
                    val id = row.optString("id")
                    if (id.isBlank()) continue
                    val cv = ContentValues().apply {
                        put("tbl", table)
                        put("id", id)
                        put("json", row.toString())
                    }
                    db.insertWithOnConflict("backup_rows", null, cv, SQLiteDatabase.CONFLICT_REPLACE)
                    rows[table] = (rows[table] ?: 0) + 1
                }
            }
            var games = 0
            for (row in backup.rows("games")) {
                if (row.optBoolean("deleted", false)) continue
                val pgn = row.optString("pgn")
                if (pgn.isBlank()) continue
                val parsed = if (HanbitNative.isLoaded) runCatching { org.json.JSONObject(HanbitNative.parsePgnJson(pgn)) }.getOrNull() else null
                val ok = parsed?.optBoolean("ok") == true
                val list = { name: String -> parsed?.optJSONArray(name)?.let { a -> List(a.length()) { a.getString(it) } }?.joinToString(" ") ?: "" }
                saveGame(
                    SavedGameRecord(
                        white = row.optString("white", "White"),
                        black = row.optString("black", "Black"),
                        result = row.optString("result", "*"),
                        pgn = pgn,
                        startFen = if (ok) parsed!!.optString("startFen", START_FEN) else START_FEN,
                        movesUci = list("ucis"),
                        movesSan = list("sans"),
                        variant = row.optString("variant", ""),
                        engineUsed = "imported",
                        whiteAccuracy = null,
                        blackAccuracy = null,
                        timestampMs = row.optLong("date", System.currentTimeMillis()),
                    )
                )
                games++
            }
            for (row in backup.rows("kv")) {
                val id = row.optString("id")
                if (id.isNotBlank()) setProgress(id, row.opt("value")?.toString() ?: "")
            }
            var lessons = 0
            for (row in backup.rows("lessonProgress")) {
                if (row.optBoolean("completed", false)) {
                    markLessonDone(row.optString("lessonId"))
                    lessons++
                }
            }
            backup.settings?.let { setProgress("backup:settings", it) }
            db.setTransactionSuccessful()
            return BackupReport(rows, games, lessons, backup.settings != null)
        } finally {
            db.endTransaction()
        }
    }

    /** The rows of one table as they were imported, for the round-trip check. */
    fun importedRows(table: String): List<String> {
        val out = mutableListOf<String>()
        readableDatabase.rawQuery("SELECT json FROM backup_rows WHERE tbl = ? ORDER BY id", arrayOf(table)).use { c ->
            while (c.moveToNext()) out.add(c.getString(0))
        }
        return out
    }
}
