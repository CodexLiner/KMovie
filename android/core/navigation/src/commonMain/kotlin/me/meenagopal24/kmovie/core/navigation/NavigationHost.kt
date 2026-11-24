package me.meenagopal24.kmovie.core.navigation

import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import org.koin.compose.getKoin

@Composable
fun NavigationHost(
    startDestination: Screens = Screens.Splash,
    navController: NavHostController
) {
    val graphs = getKoin().getAll<KMovieNavigation>()

    NavHost(
        modifier = Modifier.background(Color.Transparent),
        navController = navController,
        startDestination = startDestination,
        enterTransition = { fadeIn(animationSpec = tween(300)) },
        exitTransition = { fadeOut(animationSpec = tween(300)) },
        popEnterTransition = { fadeIn(animationSpec = tween(300)) },
        popExitTransition = { fadeOut(animationSpec = tween(300)) }
    ) {
        graphs.forEach { it.registerGraph(this, navController) }
    }
}
