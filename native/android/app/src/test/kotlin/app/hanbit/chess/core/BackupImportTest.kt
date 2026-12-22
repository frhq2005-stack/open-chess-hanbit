package app.hanbit.chess.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class BackupImportTest {
    private val fixture = """
        {
          "app": "open-chess", "version": 1, "exportedAt": 1800000000000,
          "tables": {
            "games": [
              {"id": "g1", "updatedAt": 1, "pgn": "1. e4 *", "white": "A", "black": "B", "result": "*", "source": "pgn", "date": 5},
              {"id": "g2", "updatedAt": 2, "pgn": "1. d4 *", "white": "C", "black": "D", "result": "*", "source": "pgn", "date": 6}
            ],
            "repertoire": [{"id": "r1", "updatedAt": 2, "epd": "x", "fen": "y", "uci": "e2e4", "due": 10, "color": "w"}],
            "kv": [{"id": "openingReview", "updatedAt": 3, "value": {"italian": {}}}]
          },
          "clones": [{"id": "c1", "createdAt": 7, "name": "Ana", "book": {}}],
          "settings": {"lang": "en"}
        }
    """.trimIndent()

    @Test
    fun readsEveryTableAndRow() {
        val backup = parseBackup(fixture)
        assertEquals(4, backup.totalRows)
        assertEquals(2, backup.rows("games").size)
        assertEquals(1, backup.rows("repertoire").size)
        assertEquals(1, backup.clones.size)
        assertEquals("g2", backup.rows("games")[1].getString("id"))
    }

    @Test
    fun keepsTheRowsExactly() {
        val backup = parseBackup(fixture)
        assertEquals("1. e4 *", backup.rows("games")[0].getString("pgn"))
        assertEquals("italian", backup.rows("kv")[0].getJSONObject("value").keys().next())
    }

    @Test
    fun readsSettingsWhenPresent() {
        assertTrue(parseBackup(fixture).settings!!.contains("lang"))
        val noSettings = fixture.replace("\"settings\": {\"lang\": \"en\"}", "\"settings\": null")
        assertNull(parseBackup(noSettings).settings)
    }

    @Test(expected = BackupFormatException::class)
    fun refusesAnotherApp() {
        parseBackup("""{"app":"something","version":1,"tables":{}}""")
    }

    @Test(expected = BackupFormatException::class)
    fun refusesBrokenJson() {
        parseBackup("not json")
    }

    @Test(expected = BackupFormatException::class)
    fun refusesATableThatIsNotAList() {
        parseBackup("""{"app":"open-chess","version":1,"tables":{"games":{}}}""")
    }
}
