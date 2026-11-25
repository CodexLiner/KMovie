package me.meenagopal24.kmovie

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.navigation.NavDestination.Companion.hasRoute
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import me.meenagopal24.kmovie.core.designsystem.components.KMovieBottomBar
import me.meenagopal24.kmovie.core.designsystem.components.KMovieBottomIcons
import me.meenagopal24.kmovie.core.designsystem.components.KMovieBottomNavItem
import me.meenagopal24.kmovie.core.designsystem.theme.KMovieTheme
import me.meenagopal24.kmovie.core.navigation.NavigationHost
import me.meenagopal24.kmovie.core.navigation.Screens
import me.meenagopal24.kmovie.domain.store.SessionManager
import me.meenagopal24.kmovie.resources.Res
import me.meenagopal24.kmovie.resources.nav_home
import me.meenagopal24.kmovie.resources.nav_my_list
import me.meenagopal24.kmovie.resources.nav_profile
import me.meenagopal24.kmovie.resources.nav_search
import me.meenagopal24.kmovie.ui.GlobalSignInOverlay
import org.jetbrains.compose.resources.stringResource
import org.koin.compose.koinInject

@Composable
fun App() {
    val sessionManager: SessionManager = koinInject()

    LaunchedEffect(sessionManager) {
        Initializer.initNetwork(sessionManager)
    }

    KMovieTheme {
        val navController = rememberNavController()
        val backStackEntry by navController.currentBackStackEntryAsState()
        val currentDestination = backStackEntry?.destination

        val isHome = currentDestination?.hasRoute<Screens.Home>() == true
        val isSearch = currentDestination?.hasRoute<Screens.Search>() == true
        val isWatchlist = currentDestination?.hasRoute<Screens.Watchlist>() == true
        val isProfile = currentDestination?.hasRoute<Screens.Profile>() == true
        val showBottomBar = isHome || isSearch || isWatchlist || isProfile

        fun navigateTopLevel(route: Screens) {
            navController.navigate(route) {
                popUpTo(Screens.Home) {
                    saveState = true
                }
                launchSingleTop = true
                restoreState = true
            }
        }

        Box(modifier = Modifier.fillMaxSize()) {
            NavigationHost(navController = navController)

            if (showBottomBar) {
                KMovieBottomBar(
                    modifier = Modifier.align(Alignment.BottomCenter),
                    items = listOf(
                        KMovieBottomNavItem(
                            label = stringResource(Res.string.nav_home),
                            icon = KMovieBottomIcons.Home,
                            unselectedIcon = KMovieBottomIcons.HomeOutlined,
                            selected = isHome,
                            onClick = { navigateTopLevel(Screens.Home) }
                        ),
                        KMovieBottomNavItem(
                            label = stringResource(Res.string.nav_search),
                            icon = KMovieBottomIcons.Search,
                            unselectedIcon = KMovieBottomIcons.SearchOutlined,
                            selected = isSearch,
                            onClick = { navigateTopLevel(Screens.Search) }
                        ),
                        KMovieBottomNavItem(
                            label = stringResource(Res.string.nav_my_list),
                            icon = KMovieBottomIcons.MyList,
                            unselectedIcon = KMovieBottomIcons.MyListOutlined,
                            selected = isWatchlist,
                            onClick = { navigateTopLevel(Screens.Watchlist) }
                        ),
                        KMovieBottomNavItem(
                            label = stringResource(Res.string.nav_profile),
                            icon = KMovieBottomIcons.Profile,
                            unselectedIcon = KMovieBottomIcons.ProfileOutlined,
                            selected = isProfile,
                            onClick = { navigateTopLevel(Screens.Profile) }
                        )
                    )
                )
            }

            GlobalSignInOverlay()
        }
    }
}
