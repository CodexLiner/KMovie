package me.meenagopal24.kmovie

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.navigation.compose.rememberNavController
import me.meenagopal24.kmovie.core.designsystem.theme.KMovieTheme
import me.meenagopal24.kmovie.core.navigation.NavigationHost
import me.meenagopal24.kmovie.domain.store.SessionManager
import me.meenagopal24.kmovie.ui.GlobalSignInOverlay
import me.meenagopal24.kmovie.ui.GlobalToastOverlay
import org.koin.compose.koinInject

@Composable
fun App() {
    val sessionManager: SessionManager = koinInject()

    LaunchedEffect(sessionManager) {
        Initializer.initNetwork(sessionManager)
    }

    KMovieTheme {
        val navController = rememberNavController()
        Box(modifier = Modifier.fillMaxSize()) {
            NavigationHost(navController = navController)
            GlobalToastOverlay(modifier = Modifier.align(Alignment.TopCenter))
            GlobalSignInOverlay()
        }
    }
}
