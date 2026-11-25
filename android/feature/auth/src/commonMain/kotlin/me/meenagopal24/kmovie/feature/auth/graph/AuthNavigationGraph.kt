package me.meenagopal24.kmovie.feature.auth.graph

import androidx.navigation.NavGraphBuilder
import androidx.navigation.NavHostController
import androidx.navigation.compose.composable
import me.meenagopal24.kmovie.core.navigation.KMovieNavigation
import me.meenagopal24.kmovie.core.navigation.Screens
import me.meenagopal24.kmovie.feature.auth.ActiveDevicesScreen
import me.meenagopal24.kmovie.feature.auth.LoginScreen
import me.meenagopal24.kmovie.feature.auth.ProfileScreen
import me.meenagopal24.kmovie.feature.auth.RegisterScreen
import me.meenagopal24.kmovie.feature.auth.SplashScreen

class AuthNavigationGraph : KMovieNavigation {
    override fun registerGraph(navGraphBuilder: NavGraphBuilder, navController: NavHostController) {
        with(navGraphBuilder) {
            composable<Screens.Splash> {
                SplashScreen(navController)
            }
            composable<Screens.Login> {
                LoginScreen(navController)
            }
            composable<Screens.Register> {
                RegisterScreen(navController)
            }
            composable<Screens.Profile> {
                ProfileScreen(navController)
            }
            composable<Screens.ActiveDevices> {
                ActiveDevicesScreen(
                    onBackClick = { navController.popBackStack() }
                )
            }
        }
    }
}
