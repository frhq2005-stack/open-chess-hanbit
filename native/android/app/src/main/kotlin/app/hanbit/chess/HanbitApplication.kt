package app.hanbit.chess

import android.app.Application
import app.hanbit.chess.core.AssetRepository
import app.hanbit.chess.core.EngineService
import app.hanbit.chess.core.GameDatabase
import app.hanbit.chess.core.HanbitAppState
import app.hanbit.chess.core.HanbitPreferences
import app.hanbit.chess.core.PieceCache
import app.hanbit.chess.core.SoundManager

class HanbitApplication : Application() {
    lateinit var prefs: HanbitPreferences
        private set
    lateinit var engineService: EngineService
        private set
    lateinit var pieceCache: PieceCache
        private set
    lateinit var soundManager: SoundManager
        private set
    lateinit var assetsRepo: AssetRepository
        private set
    lateinit var database: GameDatabase
        private set
    lateinit var appState: HanbitAppState
        private set

    override fun onCreate() {
        super.onCreate()
        prefs = HanbitPreferences(this)
        engineService = EngineService(this, prefs)
        pieceCache = PieceCache(this)
        soundManager = SoundManager(this).apply {
            loadPack(prefs.state.value.soundPack)
        }
        assetsRepo = AssetRepository(this)
        database = GameDatabase(this)
        appState = HanbitAppState(database)
    }

    override fun onTerminate() {
        engineService.shutdownAll()
        soundManager.release()
        pieceCache.clear()
        database.close()
        super.onTerminate()
    }
}
