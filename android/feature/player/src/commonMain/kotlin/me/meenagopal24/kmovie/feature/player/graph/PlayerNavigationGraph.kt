package me.meenagopal24.kmovie.feature.player.graph

import androidx.navigation.NavGraphBuilder
import androidx.navigation.NavHostController
import androidx.navigation.compose.composable
import androidx.navigation.toRoute
import me.meenagopal24.kmovie.core.navigation.KMovieNavigation
import me.meenagopal24.kmovie.core.navigation.Screens
import me.meenagopal24.kmovie.feature.player.PlayerScreen

class PlayerNavigationGraph : KMovieNavigation {
    override fun registerGraph(navGraphBuilder: NavGraphBuilder, navController: NavHostController) {
        navGraphBuilder.composable<Screens.Player> { backStackEntry ->
            val args = backStackEntry.toRoute<Screens.Player>()
            PlayerScreen(
                movieId = args.movieId,
                episodeId = args.episodeId,
                title = args.title,
                videoUrl = args.videoUrl,
                startPositionMs = args.startPositionMs,
                onBackClick = { navController.popBackStack() },
                onSignInClick = { navController.navigate(Screens.Login) }
            )
        }
    }
}
