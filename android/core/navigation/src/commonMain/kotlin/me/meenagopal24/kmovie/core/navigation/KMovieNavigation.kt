package me.meenagopal24.kmovie.core.navigation

import androidx.navigation.NavGraphBuilder
import androidx.navigation.NavHostController

interface KMovieNavigation {
    fun registerGraph(navGraphBuilder: NavGraphBuilder, navController: NavHostController)
}
