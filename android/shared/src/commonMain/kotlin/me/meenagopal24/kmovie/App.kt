package me.meenagopal24.kmovie

import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.navigation.compose.rememberNavController
import me.meenagopal24.kmovie.core.designsystem.theme.KMovieTheme
import me.meenagopal24.kmovie.core.navigation.NavigationHost

@Composable
fun App() {
    LaunchedEffect(Unit) {
        Initializer.initNetwork()
    }

    KMovieTheme {
        val navController = rememberNavController()
        NavigationHost(navController = navController)
    }
}
