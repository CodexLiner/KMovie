package me.meenagopal24.kmovie

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Modifier
import androidx.navigation.compose.rememberNavController
import me.meenagopal24.kmovie.core.designsystem.theme.KMovieTheme
import me.meenagopal24.kmovie.core.navigation.NavigationHost
import me.meenagopal24.kmovie.ui.GlobalSignInOverlay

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
