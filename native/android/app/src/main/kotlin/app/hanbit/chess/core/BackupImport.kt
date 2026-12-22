package app.hanbit.chess.core

import org.json.JSONObject

/**
 * The old Capacitor app's backup, read exactly as exported and never written back.
 * Pure (no Android classes), so the mapping is unit-tested on the JVM.
 */
data class ImportedBackup(
    val tables: Map<String, List<JSONObject>>,
    val clones: List<JSONObject>,
    val settings: String?,
) {
    val totalRows: Int get() = tables.values.sumOf { it.size }

    fun rows(table: String): List<JSONObject> = tables[table].orEmpty()
}

/** The file is not a Hanbit backup (or is damaged): nothing is imported. */
class BackupFormatException(message: String) : IllegalArgumentException(message)

/**
 * Reads the export envelope `{ app: "open-chess", version, exportedAt, tables, clones, settings }`.
 * The `app` marker is the old app's own, kept as it is for compatibility.
 */
fun parseBackup(json: String): ImportedBackup {
    val root = try {
        JSONObject(json)
    } catch (e: Exception) {
        throw BackupFormatException("not JSON: ${e.message}")
    }
    if (root.optString("app") != "open-chess") throw BackupFormatException("not a Hanbit backup")
    val tablesJson = root.optJSONObject("tables") ?: throw BackupFormatException("no tables")
    val tables = linkedMapOf<String, List<JSONObject>>()
    for (name in tablesJson.keys()) {
        val array = tablesJson.optJSONArray(name) ?: throw BackupFormatException("table $name is not a list")
        tables[name] = List(array.length()) { i ->
            array.optJSONObject(i) ?: throw BackupFormatException("row $i of $name is not an object")
        }
    }
    val clonesJson = root.optJSONArray("clones")
    val clones = if (clonesJson == null) emptyList() else List(clonesJson.length()) { clonesJson.getJSONObject(it) }
    return ImportedBackup(tables = tables, clones = clones, settings = root.optJSONObject("settings")?.toString())
}
