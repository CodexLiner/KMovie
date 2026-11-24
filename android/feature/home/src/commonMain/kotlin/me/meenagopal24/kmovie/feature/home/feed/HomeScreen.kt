package me.meenagopal24.kmovie.feature.home.feed

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import me.meenagopal24.kmovie.core.designsystem.components.ContinueWatchingSectionRow
import me.meenagopal24.kmovie.core.designsystem.components.HeroFeaturedCarousel
import me.meenagopal24.kmovie.core.designsystem.components.KMovieTopBar
import me.meenagopal24.kmovie.core.designsystem.components.MovieSectionRow
import me.meenagopal24.kmovie.feature.home.feed.components.HomeSkeleton
import me.meenagopal24.kmovie.resources.Res
import me.meenagopal24.kmovie.resources.failed_to_load_content
import me.meenagopal24.kmovie.resources.oops
import me.meenagopal24.kmovie.resources.retry
import org.jetbrains.compose.resources.stringResource
import org.koin.compose.viewmodel.koinViewModel

@Composable
fun HomeScreen(
    onMovieClick: (String) -> Unit = {},
    onProfileClick: () -> Unit = {},
    viewModel: HomeViewModel = koinViewModel()
) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()

    LaunchedEffect(viewModel) {
        viewModel.uiEffect.collect { effect ->
            when (effect) {
                is HomeUiEffect.NavigateToMovieDetails -> onMovieClick(effect.movieId)
                is HomeUiEffect.ShowToast -> {}
            }
        }
    }

    HomeScreenContent(
        uiState = uiState,
        onEvent = viewModel::onEvent,
        onProfileClick = onProfileClick
    )
}

@Composable
fun HomeScreenContent(
    uiState: HomeUiState,
    onEvent: (HomeUiEvent) -> Unit,
    onProfileClick: () -> Unit = {},
    modifier: Modifier = Modifier
) {
    Box(
        modifier = modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        PullToRefreshBox(
            isRefreshing = uiState.isRefreshing,
            onRefresh = { onEvent(HomeUiEvent.RefreshFeed) },
            modifier = Modifier.fillMaxSize()
        ) {
            when {
                uiState.isLoading && uiState.homeData == null -> {
                    HomeSkeleton()
                }

                uiState.isError && uiState.homeData == null -> {
                    HomeErrorContent(
                        errorMessage = uiState.errorMessage ?: stringResource(Res.string.failed_to_load_content),
                        onRetry = { onEvent(HomeUiEvent.Retry) }
                    )
                }

                uiState.homeData != null -> {
                    val homeData = uiState.homeData
                    val heroItems = homeData.hero?.items.orEmpty()
                    val sections = homeData.sections.filter { it.items.isNotEmpty() }

                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(bottom = 32.dp)
                    ) {
                        if (heroItems.isNotEmpty()) {
                            item(key = "hero_carousel") {
                                HeroFeaturedCarousel(
                                    movies = heroItems,
                                    onMovieClick = { movieId ->
                                        onEvent(HomeUiEvent.OnMovieClick(movieId))
                                    }
                                )
                                Spacer(modifier = Modifier.height(12.dp))
                            }
                        }

                        items(
                            items = sections,
                            key = { section -> section.id.ifEmpty { section.title } }
                        ) { section ->
                            if (section.type == "continue_watching" || section.id == "continue_watching") {
                                ContinueWatchingSectionRow(
                                    title = section.title,
                                    movies = section.items,
                                    onMovieClick = { movieId ->
                                        onEvent(HomeUiEvent.OnMovieClick(movieId))
                                    }
                                )
                            } else {
                                MovieSectionRow(
                                    title = section.title,
                                    movies = section.items,
                                    onMovieClick = { movieId ->
                                        onEvent(HomeUiEvent.OnMovieClick(movieId))
                                    }
                                )
                            }
                        }
                    }
                }
            }
        }

        KMovieTopBar(
            modifier = Modifier.align(Alignment.TopCenter),
            actions = {
                Box(
                    modifier = Modifier
                        .padding(end = 8.dp)
                        .size(34.dp)
                        .clip(CircleShape)
                        .background(MaterialTheme.colorScheme.surfaceVariant)
                        .clickable { onProfileClick() },
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = "P",
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }
        )
    }
}

@Composable
private fun HomeErrorContent(
    errorMessage: String,
    onRetry: () -> Unit,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Text(
            text = stringResource(Res.string.oops),
            style = MaterialTheme.typography.headlineMedium.copy(fontWeight = FontWeight.Bold),
            color = MaterialTheme.colorScheme.onBackground
        )

        Spacer(modifier = Modifier.height(8.dp))

        Text(
            text = errorMessage,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center
        )

        Spacer(modifier = Modifier.height(24.dp))

        Button(
            onClick = onRetry,
            shape = RoundedCornerShape(24.dp),
            colors = ButtonDefaults.buttonColors(
                containerColor = MaterialTheme.colorScheme.primary,
                contentColor = MaterialTheme.colorScheme.onPrimary
            )
        ) {
            Text(
                text = stringResource(Res.string.retry),
                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp)
            )
        }
    }
}
