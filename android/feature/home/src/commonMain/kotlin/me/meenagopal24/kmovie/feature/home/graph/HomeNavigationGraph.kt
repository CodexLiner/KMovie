package me.meenagopal24.kmovie.feature.home.graph

import androidx.navigation.NavGraphBuilder
import androidx.navigation.NavHostController
import androidx.navigation.compose.composable
import androidx.navigation.toRoute
import me.meenagopal24.kmovie.core.navigation.KMovieNavigation
import me.meenagopal24.kmovie.core.navigation.Screens
import me.meenagopal24.kmovie.feature.home.collection.CollectionDetailsScreen
import me.meenagopal24.kmovie.feature.home.details.MovieDetailsScreen
import me.meenagopal24.kmovie.feature.home.feed.HomeScreen
import me.meenagopal24.kmovie.feature.home.genre.GenreBrowseScreen
import me.meenagopal24.kmovie.feature.home.history.WatchHistoryScreen
import me.meenagopal24.kmovie.feature.home.person.PersonDetailsScreen
import me.meenagopal24.kmovie.feature.home.search.SearchScreen
import me.meenagopal24.kmovie.feature.home.seeall.SectionSeeAllScreen
import me.meenagopal24.kmovie.feature.home.watchlist.WatchlistScreen

class HomeNavigationGraph : KMovieNavigation {
    override fun registerGraph(navGraphBuilder: NavGraphBuilder, navController: NavHostController) {
        navGraphBuilder.composable<Screens.Home> {
            HomeScreen(
                onMovieClick = { movieId ->
                    navController.navigate(Screens.MovieDetails(movieId))
                },
                onCollectionClick = { collectionId, title ->
                    navController.navigate(Screens.CollectionDetails(collectionId = collectionId, title = title))
                },
                onPlayClick = { movieId, title, startPosMs, episodeId ->
                    navController.navigate(
                        Screens.Player(
                            movieId = movieId,
                            episodeId = episodeId,
                            title = title,
                            startPositionMs = startPosMs
                        )
                    )
                },
                onSeeAllClick = { sectionId, title ->
                    navController.navigate(Screens.SectionSeeAll(sectionId = sectionId, title = title))
                },
                onSearchClick = {
                    navController.navigate(Screens.Search)
                },
                onWatchlistClick = {
                    navController.navigate(Screens.Watchlist)
                },
                onProfileClick = {
                    navController.navigate(Screens.Profile)
                }
            )
        }

        navGraphBuilder.composable<Screens.Search> {
            SearchScreen(
                onBackClick = { navController.popBackStack() },
                onMovieClick = { movieId ->
                    navController.navigate(Screens.MovieDetails(movieId))
                },
                onGenreClick = { genreId, title ->
                    navController.navigate(Screens.GenreBrowse(genreId = genreId, title = title))
                }
            )
        }

        navGraphBuilder.composable<Screens.Watchlist> {
            WatchlistScreen(
                onBackClick = { navController.popBackStack() },
                onMovieClick = { movieId ->
                    navController.navigate(Screens.MovieDetails(movieId))
                },
                onExploreClick = {
                    navController.popBackStack(Screens.Home, inclusive = false)
                }
            )
        }

        navGraphBuilder.composable<Screens.SectionSeeAll> { backStackEntry ->
            val args = backStackEntry.toRoute<Screens.SectionSeeAll>()
            SectionSeeAllScreen(
                sectionId = args.sectionId,
                title = args.title,
                onBackClick = { navController.popBackStack() },
                onMovieClick = { movieId ->
                    navController.navigate(Screens.MovieDetails(movieId))
                },
                onCollectionClick = { collectionId, title ->
                    navController.navigate(Screens.CollectionDetails(collectionId = collectionId, title = title))
                }
            )
        }

        navGraphBuilder.composable<Screens.CollectionDetails> { backStackEntry ->
            val args = backStackEntry.toRoute<Screens.CollectionDetails>()
            CollectionDetailsScreen(
                collectionId = args.collectionId,
                title = args.title,
                onBackClick = { navController.popBackStack() },
                onMovieClick = { movieId ->
                    navController.navigate(Screens.MovieDetails(movieId))
                }
            )
        }

        navGraphBuilder.composable<Screens.MovieDetails> { backStackEntry ->
            val args = backStackEntry.toRoute<Screens.MovieDetails>()
            MovieDetailsScreen(
                movieId = args.movieId,
                onBackClick = { navController.popBackStack() },
                onMovieClick = { movieId ->
                    navController.navigate(Screens.MovieDetails(movieId))
                },
                onPersonClick = { personId, name ->
                    navController.navigate(Screens.PersonDetails(personId = personId, name = name))
                },
                onGenreClick = { genreId, name ->
                    navController.navigate(Screens.GenreBrowse(genreId = genreId, title = name))
                },
                onPlayClick = { movieId, title, episodeId ->
                    navController.navigate(
                        Screens.Player(
                            movieId = movieId,
                            episodeId = episodeId,
                            title = title
                        )
                    )
                },
                onTrailerClick = { movieId, title, videoUrl ->
                    navController.navigate(
                        Screens.Player(
                            movieId = movieId,
                            title = title,
                            videoUrl = videoUrl
                        )
                    )
                }
            )
        }

        navGraphBuilder.composable<Screens.PersonDetails> { backStackEntry ->
            val args = backStackEntry.toRoute<Screens.PersonDetails>()
            PersonDetailsScreen(
                personId = args.personId,
                name = args.name,
                onBackClick = { navController.popBackStack() },
                onMovieClick = { movieId ->
                    navController.navigate(Screens.MovieDetails(movieId))
                }
            )
        }

        navGraphBuilder.composable<Screens.WatchHistory> {
            WatchHistoryScreen(
                onBackClick = { navController.popBackStack() },
                onMovieClick = { movieId ->
                    navController.navigate(Screens.MovieDetails(movieId))
                }
            )
        }

        navGraphBuilder.composable<Screens.GenreBrowse> { backStackEntry ->
            val args = backStackEntry.toRoute<Screens.GenreBrowse>()
            GenreBrowseScreen(
                genreId = args.genreId,
                title = args.title,
                onBackClick = { navController.popBackStack() },
                onMovieClick = { movieId ->
                    navController.navigate(Screens.MovieDetails(movieId))
                }
            )
        }
    }
}
