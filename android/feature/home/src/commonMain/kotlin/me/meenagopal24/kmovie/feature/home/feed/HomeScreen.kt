package me.meenagopal24.kmovie.feature.home.feed

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import me.meenagopal24.kmovie.core.designsystem.components.CollectionSectionRow
import me.meenagopal24.kmovie.core.designsystem.components.ContinueWatchingSectionRow
import me.meenagopal24.kmovie.core.designsystem.components.DynamicGradientContainer
import me.meenagopal24.kmovie.core.designsystem.components.HeroFeaturedCarousel
import me.meenagopal24.kmovie.core.designsystem.components.KMovieTopBar
import me.meenagopal24.kmovie.core.designsystem.components.MovieSectionRow
import me.meenagopal24.kmovie.core.designsystem.components.Top10SectionRow
import me.meenagopal24.kmovie.core.network.models.NetworkClientConfig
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
    onCollectionClick: (collectionId: String, title: String) -> Unit = { _, _ -> },
    onPlayClick: (movieId: String, title: String, startPositionMs: Long?) -> Unit = { _, _, _ -> },
    onSeeAllClick: (sectionId: String, title: String) -> Unit = { _, _ -> },
    onProfileClick: () -> Unit = {},
    viewModel: HomeViewModel = koinViewModel()
) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()

    LaunchedEffect(viewModel) {
        viewModel.uiEffect.collect { effect ->
            when (effect) {
                is HomeUiEffect.NavigateToMovieDetails -> onMovieClick(effect.movieId)
                is HomeUiEffect.NavigateToCollection -> onCollectionClick(effect.collectionId, effect.title)
                is HomeUiEffect.NavigateToPlayer -> onPlayClick(effect.movieId, effect.title, effect.startPositionMs)
                is HomeUiEffect.NavigateToSeeAll -> onSeeAllClick(effect.sectionId, effect.title)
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
    var selectedCategory by remember { mutableStateOf("All") }
    val categories = remember(uiState.categories) {
        if (uiState.categories.isNotEmpty()) {
            uiState.categories
        } else {
            listOf("All", "Movies", "Series", "Action", "Drama", "Sci-Fi", "Comedy", "Thriller")
        }
    }

    val heroMovieSeed = uiState.homeData?.hero?.items?.firstOrNull()?.let {
        it.fullBackdropUrl(NetworkClientConfig.baseUrl) ?: it.id
    } ?: ""

    DynamicGradientContainer(
        seedKey = heroMovieSeed,
        modifier = modifier.fillMaxSize()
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
                    val rawSections = homeData.sections.filter { it.items.isNotEmpty() }

                    val sections = if (selectedCategory == "All") {
                        rawSections
                    } else {
                        rawSections.mapNotNull { section ->
                            val isSectionMatch = section.title.contains(selectedCategory, ignoreCase = true)
                            val filteredItems = section.items.filter { movie ->
                                isSectionMatch ||
                                        movie.genres.any { it.contains(selectedCategory, ignoreCase = true) || selectedCategory.contains(it, ignoreCase = true) } ||
                                        (selectedCategory == "Movies" && !movie.isContinueWatching) ||
                                        (selectedCategory == "Series" && movie.isContinueWatching)
                            }
                            if (filteredItems.isNotEmpty()) section.copy(items = filteredItems) else null
                        }
                    }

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
                                    },
                                    onPlayClick = { movieId, title ->
                                        onEvent(HomeUiEvent.OnPlayClick(movieId, title))
                                    }
                                )
                                Spacer(modifier = Modifier.height(10.dp))
                            }
                        }

                        item(key = "category_chips") {
                            CategoryFilterRow(
                                categories = categories,
                                selectedCategory = selectedCategory,
                                onSelectCategory = { category -> selectedCategory = category },
                                modifier = Modifier.padding(vertical = 6.dp)
                            )
                            Spacer(modifier = Modifier.height(8.dp))
                        }

                        items(
                            items = sections,
                            key = { section -> section.id.ifEmpty { section.title } }
                        ) { section ->
                            when {
                                section.type == "continue_watching" || section.id == "continue_watching" -> {
                                    ContinueWatchingSectionRow(
                                        title = section.title,
                                        movies = section.items,
                                        onPlayClick = { movieId, title, startPosMs ->
                                            onEvent(HomeUiEvent.OnPlayClick(movieId, title, startPosMs))
                                        }
                                    )
                                }

                                section.type == "top_10" || section.title.contains("Top 10", ignoreCase = true) || section.title.contains("Trending", ignoreCase = true) -> {
                                    Top10SectionRow(
                                        title = section.title,
                                        movies = section.items,
                                        onMovieClick = { movieId ->
                                            onEvent(HomeUiEvent.OnMovieClick(movieId))
                                        }
                                    )
                                }

                                section.type == "collection_carousel" || section.id == "collections" -> {
                                    CollectionSectionRow(
                                        title = section.title,
                                        collections = section.items,
                                        onCollectionClick = { collection ->
                                            onEvent(HomeUiEvent.OnCollectionClick(collection.id, collection.title))
                                        },
                                        onSeeAllClick = if (section.id.isNotBlank()) {
                                            { onEvent(HomeUiEvent.OnSeeAllClick(section.id, section.title)) }
                                        } else null
                                    )
                                }

                                else -> {
                                    MovieSectionRow(
                                        title = section.title,
                                        movies = section.items,
                                        onMovieClick = { movieId ->
                                            onEvent(HomeUiEvent.OnMovieClick(movieId))
                                        },
                                        onSeeAllClick = if (section.id.isNotBlank()) {
                                            { onEvent(HomeUiEvent.OnSeeAllClick(section.id, section.title)) }
                                        } else null
                                    )
                                }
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
private fun CategoryFilterRow(
    categories: List<String>,
    selectedCategory: String,
    onSelectCategory: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    LazyRow(
        contentPadding = PaddingValues(horizontal = 16.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        modifier = modifier.fillMaxWidth()
    ) {
        items(categories) { category ->
            val isSelected = category == selectedCategory
            FilterChip(
                selected = isSelected,
                onClick = { onSelectCategory(category) },
                label = {
                    Text(
                        text = category,
                        style = MaterialTheme.typography.labelMedium.copy(
                            fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium
                        )
                    )
                },
                colors = FilterChipDefaults.filterChipColors(
                    containerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
                    labelColor = MaterialTheme.colorScheme.onSurfaceVariant,
                    selectedContainerColor = MaterialTheme.colorScheme.primary,
                    selectedLabelColor = MaterialTheme.colorScheme.onPrimary
                ),
                border = FilterChipDefaults.filterChipBorder(
                    enabled = true,
                    selected = isSelected,
                    borderColor = Color.Transparent,
                    selectedBorderColor = Color.Transparent
                ),
                shape = RoundedCornerShape(20.dp)
            )
        }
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
