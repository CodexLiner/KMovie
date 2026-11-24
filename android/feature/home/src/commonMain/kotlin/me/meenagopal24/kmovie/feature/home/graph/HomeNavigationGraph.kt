package me.meenagopal24.kmovie.feature.home.graph

import androidx.navigation.NavGraphBuilder
import androidx.navigation.NavHostController
import androidx.navigation.compose.composable
import me.meenagopal24.kmovie.core.navigation.KMovieNavigation
import me.meenagopal24.kmovie.core.navigation.Screens
import me.meenagopal24.kmovie.feature.home.HomeScreen

class HomeNavigationGraph : KMovieNavigation {
    override fun registerGraph(navGraphBuilder: NavGraphBuilder, navController: NavHostController) {
        navGraphBuilder.composable<Screens.Home> {
            HomeScreen(
                onMovieClick = { movieId ->
                    navController.navigate(Screens.MovieDetails(movieId))
                }
            )
        }
    }
}
