package app.hanbit.chess

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import app.hanbit.chess.ui.screens.HanbitApp
import app.hanbit.chess.ui.theme.HanbitTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val app = application as HanbitApplication
        setContent {
            val state by app.prefs.state.collectAsState()
            HanbitTheme(
                themeMode = state.themeMode,
                highContrast = state.highContrast,
                boardTheme = state.boardTheme,
            ) {
                HanbitApp(
                    engineService = app.engineService,
                    prefs = app.prefs,
                    pieceCache = app.pieceCache,
                    soundManager = app.soundManager,
                    assetsRepo = app.assetsRepo,
                    database = app.database,
                    appState = app.appState,
                )
            }
        }
    }
}
