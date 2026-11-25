package me.meenagopal24.kmovie.feature.home.genre

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.grid.rememberLazyGridState
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import me.meenagopal24.kmovie.core.designsystem.components.KMovieTopBar
import me.meenagopal24.kmovie.core.designsystem.components.MovieCardItem
import me.meenagopal24.kmovie.feature.home.seeall.components.SectionSeeAllCardSkeleton
import me.meenagopal24.kmovie.feature.home.seeall.components.SectionSeeAllSkeleton
import me.meenagopal24.kmovie.resources.Res
import me.meenagopal24.kmovie.resources.no_movies_in_genre
import org.jetbrains.compose.resources.stringResource
import org.koin.compose.viewmodel.koinViewModel

@Composable
fun GenreBrowseScreen(
    genreId: String,
    title: String,
    onBackClick: () -> Unit,
    onMovieClick: (String) -> Unit,
    viewModel: GenreBrowseViewModel = koinViewModel()
) {
    LaunchedEffect(genreId) {
        viewModel.init(genreId)
    }

    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    val gridState = rememberLazyGridState()

    val shouldLoadMore by remember {
        derivedStateOf {
            val lastVisible = gridState.layoutInfo.visibleItemsInfo.lastOrNull()?.index ?: 0
            val total = gridState.layoutInfo.totalItemsCount
            lastVisible >= total - 4 && uiState.hasMore && !uiState.isLoadingMore
        }
    }

    LaunchedEffect(shouldLoadMore) {
        if (shouldLoadMore) viewModel.loadNextPage()
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        KMovieTopBar(
            title = title,
            onBackClick = onBackClick,
            backgroundBrush = null,
            backgroundColor = MaterialTheme.colorScheme.background,
            contentColor = MaterialTheme.colorScheme.onBackground
        )

        when {
            uiState.isLoading -> SectionSeeAllSkeleton()

            uiState.items.isEmpty() -> {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(40.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = stringResource(Res.string.no_movies_in_genre),
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        textAlign = TextAlign.Center
                    )
                }
            }

            else -> {
                LazyVerticalGrid(
                    columns = GridCells.Fixed(3),
                    state = gridState,
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 12.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.fillMaxSize()
                ) {
                    items(items = uiState.items, key = { it.id }) { movie ->
                        MovieCardItem(
                            movie = movie,
                            onMovieClick = onMovieClick
                        )
                    }

                    if (uiState.isLoadingMore) {
                        items(6) { SectionSeeAllCardSkeleton() }
                    }
                }
            }
        }
    }
}
