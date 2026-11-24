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
import androidx.compose.material3.Text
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
import org.koin.compose.viewmodel.koinViewModel

@Composable
fun HomeScreen(
    onMovieClick: (String) -> Unit = {},
    viewModel: HomeViewModel = koinViewModel()
) {
    val state by viewModel.homeFeedState.collectAsStateWithLifecycle()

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
                when (val feed = state) {
                    is ResponseResult.Loading -> {
                        CircularProgressIndicator(
                            modifier = Modifier.align(Alignment.Center),
                            color = MaterialTheme.colorScheme.primary
                        )
                    }
                    is ResponseResult.Success -> {
                        val homeData = feed.data
                        val heroItems = homeData.hero?.items.orEmpty()
                        Column(
                            modifier = Modifier
                                .fillMaxSize()
                                .verticalScroll(rememberScrollState())
                        ) {
                            if (heroItems.isNotEmpty()) {
                                HeroFeaturedCarousel(
                                    movies = heroItems,
                                    onMovieClick = onMovieClick
                                )
                                Spacer(modifier = Modifier.height(8.dp))
                            }

                            homeData.sections.forEach { section ->
                                if (section.items.isNotEmpty()) {
                                    MovieSectionRow(
                                        title = section.title,
                                        movies = section.items,
                                        onMovieClick = onMovieClick
                                    )
                                }
                            }

                            Spacer(modifier = Modifier.height(32.dp))
                        }
                    }
                    is ResponseResult.Error -> {
                        Text(
                            text = feed.message,
                            color = MaterialTheme.colorScheme.error,
                            modifier = Modifier.align(Alignment.Center)
                        )
                    }
                    ResponseResult.NetworkError -> {
                        Text(
                            text = "Network connection failed",
                            color = MaterialTheme.colorScheme.error,
                            modifier = Modifier.align(Alignment.Center)
                        )
                    }
                }
            }
        }
    }
}
