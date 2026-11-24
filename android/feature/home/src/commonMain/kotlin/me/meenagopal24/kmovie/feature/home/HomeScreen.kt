package me.meenagopal24.kmovie.feature.home

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.feature.home.components.HeroFeaturedCarousel
import me.meenagopal24.kmovie.feature.home.components.KMovieTopBar
import me.meenagopal24.kmovie.feature.home.components.MovieSectionRow
import me.meenagopal24.kmovie.feature.home.theme.KMovieTheme
import me.meenagopal24.kmovie.resources.Res
import me.meenagopal24.kmovie.resources.action_and_scifi
import me.meenagopal24.kmovie.resources.popular_movies
import me.meenagopal24.kmovie.resources.trending_now
import org.jetbrains.compose.resources.stringResource
import org.koin.compose.viewmodel.koinViewModel

@Composable
fun HomeScreen(
    onMovieClick: (String) -> Unit = {},
    viewModel: HomeViewModel = koinViewModel()
) {
    val state by viewModel.uiState.collectAsStateWithLifecycle()

    KMovieTheme {
        Scaffold(
            topBar = {
                KMovieTopBar()
            },
            containerColor = MaterialTheme.colorScheme.background
        ) { paddingValues ->
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(paddingValues)
                    .background(MaterialTheme.colorScheme.background)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .verticalScroll(rememberScrollState())
                ) {
                    when (val featured = state.featuredMovies) {
                        is ResponseResult.Success -> {
                            HeroFeaturedCarousel(
                                movies = featured.data,
                                onMovieClick = onMovieClick
                            )
                        }
                        is ResponseResult.Loading -> {
                            Box(
                                modifier = Modifier
                                    .fillMaxSize()
                                    .height(250.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                CircularProgressIndicator(color = MaterialTheme.colorScheme.primary)
                            }
                        }
                        else -> {}
                    }

                    Spacer(modifier = Modifier.height(8.dp))

                    when (val trending = state.trendingMovies) {
                        is ResponseResult.Success -> {
                            MovieSectionRow(
                                title = stringResource(Res.string.trending_now),
                                movies = trending.data,
                                onMovieClick = onMovieClick
                            )
                        }
                        else -> {}
                    }

                    when (val popular = state.popularMovies) {
                        is ResponseResult.Success -> {
                            MovieSectionRow(
                                title = stringResource(Res.string.popular_movies),
                                movies = popular.data,
                                onMovieClick = onMovieClick
                            )
                        }
                        else -> {}
                    }

                    when (val popular = state.popularMovies) {
                        is ResponseResult.Success -> {
                            MovieSectionRow(
                                title = stringResource(Res.string.action_and_scifi),
                                movies = popular.data.reversed(),
                                onMovieClick = onMovieClick
                            )
                        }
                        else -> {}
                    }

                    Spacer(modifier = Modifier.height(32.dp))
                }
            }
        }
    }
}
