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
import androidx.compose.foundation.lazy.rememberLazyListState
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
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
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
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dev.chrisbanes.haze.hazeSource
import dev.chrisbanes.haze.rememberHazeState
import me.meenagopal24.kmovie.core.designsystem.components.CollectionSectionRow
import me.meenagopal24.kmovie.core.designsystem.components.ContinueWatchingSectionRow
import me.meenagopal24.kmovie.core.designsystem.components.DynamicGradientContainer
import me.meenagopal24.kmovie.core.designsystem.components.HeroFeaturedCarousel
import me.meenagopal24.kmovie.core.designsystem.components.KMovieBottomBar
import me.meenagopal24.kmovie.core.designsystem.components.KMovieBottomIcons
import me.meenagopal24.kmovie.core.designsystem.components.KMovieBottomNavItem
import me.meenagopal24.kmovie.core.designsystem.components.KMovieTopBar
import me.meenagopal24.kmovie.core.designsystem.components.KMovieTopBarBackdrop
import me.meenagopal24.kmovie.core.designsystem.components.MovieSectionRow
import me.meenagopal24.kmovie.core.designsystem.components.Top10SectionRow
import me.meenagopal24.kmovie.core.network.models.NetworkClientConfig
import me.meenagopal24.kmovie.feature.home.feed.components.HomeSkeleton
import me.meenagopal24.kmovie.resources.Res
import me.meenagopal24.kmovie.resources.failed_to_load_content
import me.meenagopal24.kmovie.resources.home_sign_in_prompt
import me.meenagopal24.kmovie.resources.nav_home
import me.meenagopal24.kmovie.resources.nav_my_list
import me.meenagopal24.kmovie.resources.nav_search
import me.meenagopal24.kmovie.resources.oops
import me.meenagopal24.kmovie.resources.remove_from_continue_watching
import me.meenagopal24.kmovie.resources.retry
import me.meenagopal24.kmovie.resources.sign_in
import org.jetbrains.compose.resources.stringResource
import org.koin.compose.viewmodel.koinViewModel

@Composable
fun HomeScreen(
    onMovieClick: (String) -> Unit = {},
    onCollectionClick: (collectionId: String, title: String) -> Unit = { _, _ -> },
    onPlayClick: (movieId: String, title: String, startPositionMs: Long?, episodeId: String?) -> Unit = { _, _, _, _ -> },
    onSeeAllClick: (sectionId: String, title: String) -> Unit = { _, _ -> },
    onSearchClick: () -> Unit = {},
    onWatchlistClick: () -> Unit = {},
    onProfileClick: () -> Unit = {},
    viewModel: HomeViewModel = koinViewModel()
) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    val lifecycleOwner = LocalLifecycleOwner.current
    var skipInitialResume by remember { mutableStateOf(true) }
    var hasShownSignInPrompt by remember { mutableStateOf(false) }
    val homeSignInPrompt = stringResource(Res.string.home_sign_in_prompt)
    val signInLabel = stringResource(Res.string.sign_in)

    LaunchedEffect(uiState.requiresSignIn, uiState.homeData) {
        if (uiState.requiresSignIn && uiState.homeData != null && !hasShownSignInPrompt) {
            hasShownSignInPrompt = true
            viewModel.promptSignIn(homeSignInPrompt, signInLabel)
        }
    }

    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_RESUME -> {
                    if (skipInitialResume) {
                        skipInitialResume = false
                    } else {
                        viewModel.onEvent(HomeUiEvent.SilentRefresh)
                    }
                }
                Lifecycle.Event.ON_PAUSE -> {
                    viewModel.dismissSignInPrompt()
                }
                else -> Unit
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose {
            lifecycleOwner.lifecycle.removeObserver(observer)
            viewModel.dismissSignInPrompt()
        }
    }

    LaunchedEffect(viewModel) {
        viewModel.uiEffect.collect { effect ->
            when (effect) {
                is HomeUiEffect.NavigateToMovieDetails -> onMovieClick(effect.movieId)
                is HomeUiEffect.NavigateToCollection -> onCollectionClick(effect.collectionId, effect.title)
                is HomeUiEffect.NavigateToPlayer -> onPlayClick(effect.movieId, effect.title, effect.startPositionMs, effect.episodeId)
                is HomeUiEffect.NavigateToSeeAll -> onSeeAllClick(effect.sectionId, effect.title)
                is HomeUiEffect.ShowToast -> {}
            }
        }
    }

    HomeScreenContent(
        uiState = uiState,
        onEvent = viewModel::onEvent,
        onSearchClick = onSearchClick,
        onWatchlistClick = onWatchlistClick,
        onProfileClick = onProfileClick
    )
}

@Composable
fun HomeScreenContent(
    uiState: HomeUiState,
    onEvent: (HomeUiEvent) -> Unit,
    onSearchClick: () -> Unit = {},
    onWatchlistClick: () -> Unit = {},
    onProfileClick: () -> Unit = {},
    modifier: Modifier = Modifier
) {
    val listState = rememberLazyListState()
    val hazeState = rememberHazeState()
    val isScrolled by remember {
        derivedStateOf {
            listState.firstVisibleItemIndex > 0 || listState.firstVisibleItemScrollOffset > 40
        }
    }

    val firstHero = uiState.homeData?.hero?.items?.firstOrNull()
    var activeHeroSeed by remember(firstHero?.id) {
        mutableStateOf(
            firstHero?.let { it.fullBackdropUrl(NetworkClientConfig.baseUrl) ?: it.fullPosterUrl(NetworkClientConfig.baseUrl) ?: it.id } ?: ""
        )
    }

    DynamicGradientContainer(
        seedKey = activeHeroSeed,
        enabled = !(uiState.isLoading && uiState.homeData == null),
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
                    val sections = uiState.visibleSections

                    LazyColumn(
                        state = listState,
                        modifier = Modifier
                            .fillMaxSize()
                            .hazeSource(state = hazeState),
                        contentPadding = PaddingValues(bottom = 104.dp)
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
                                    },
                                    onActiveMovieChanged = { activeMovie ->
                                        val nextSeed = activeMovie.fullBackdropUrl(NetworkClientConfig.baseUrl)
                                            ?: activeMovie.fullPosterUrl(NetworkClientConfig.baseUrl)
                                            ?: activeMovie.id
                                        if (nextSeed.isNotBlank()) {
                                            activeHeroSeed = nextSeed
                                        }
                                    }
                                )
                                Spacer(modifier = Modifier.height(10.dp))
                            }
                        }

                        if (uiState.categories.size > 1) {
                            item(key = "category_chips") {
                                CategoryFilterRow(
                                    categories = uiState.categories,
                                    selectedCategory = uiState.selectedCategory,
                                    onSelectCategory = { category ->
                                        onEvent(HomeUiEvent.OnCategorySelected(category))
                                    },
                                    modifier = Modifier.padding(vertical = 6.dp)
                                )
                                Spacer(modifier = Modifier.height(8.dp))
                            }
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
                                        onPlayClick = { movieId, title, startPosMs, episodeId ->
                                            onEvent(HomeUiEvent.OnPlayClick(movieId, title, startPosMs, episodeId))
                                        },
                                        onRemoveClick = { movieId ->
                                            onEvent(HomeUiEvent.RemoveFromContinueWatching(movieId))
                                        },
                                        removeLabel = stringResource(Res.string.remove_from_continue_watching)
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

        KMovieTopBarBackdrop(
            hazeState = hazeState,
            isScrolled = isScrolled,
            modifier = Modifier.align(Alignment.TopCenter)
        )

        KMovieTopBar(
            modifier = Modifier.align(Alignment.TopCenter),
            backgroundBrush = null,
            backgroundColor = Color.Transparent,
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

        KMovieBottomBar(
            modifier = Modifier.align(Alignment.BottomCenter),
            hazeState = hazeState,
            items = listOf(
                KMovieBottomNavItem(
                    label = stringResource(Res.string.nav_home),
                    icon = KMovieBottomIcons.Home,
                    unselectedIcon = KMovieBottomIcons.HomeOutlined,
                    selected = true,
                    onClick = { }
                ),
                KMovieBottomNavItem(
                    label = stringResource(Res.string.nav_search),
                    icon = KMovieBottomIcons.Search,
                    unselectedIcon = KMovieBottomIcons.SearchOutlined,
                    selected = false,
                    onClick = onSearchClick
                ),
                KMovieBottomNavItem(
                    label = stringResource(Res.string.nav_my_list),
                    icon = KMovieBottomIcons.MyList,
                    unselectedIcon = KMovieBottomIcons.MyListOutlined,
                    selected = false,
                    onClick = onWatchlistClick
                )
            )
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
