package me.meenagopal24.kmovie

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Modifier
import androidx.navigation.compose.rememberNavController
import me.meenagopal24.kmovie.core.designsystem.components.GlobalSignInOverlay
import me.meenagopal24.kmovie.core.designsystem.theme.KMovieTheme
import me.meenagopal24.kmovie.core.navigation.NavigationHost

@Composable
fun App() {
    LaunchedEffect(Unit) {
        Initializer.initNetwork()
    }

    KMovieTheme {
        val navController = rememberNavController()
        Box(modifier = Modifier.fillMaxSize()) {
            NavigationHost(navController = navController)
            GlobalSignInOverlay()
        }
    }
}
