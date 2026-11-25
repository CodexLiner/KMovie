package me.meenagopal24.kmovie.feature.home.seeall

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.grid.rememberLazyGridState
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import me.meenagopal24.kmovie.core.designsystem.components.CollectionCardItem
import me.meenagopal24.kmovie.core.designsystem.components.KMovieTopBar
import me.meenagopal24.kmovie.core.designsystem.components.MovieCardItem
import me.meenagopal24.kmovie.feature.home.seeall.components.SectionSeeAllCardSkeleton
import me.meenagopal24.kmovie.feature.home.seeall.components.SectionSeeAllSkeleton
import org.koin.compose.viewmodel.koinViewModel

@Composable
fun SectionSeeAllScreen(
    sectionId: String,
    title: String,
    onBackClick: () -> Unit,
    onMovieClick: (String) -> Unit,
    onCollectionClick: (String, String) -> Unit = { _, _ -> },
    viewModel: SectionSeeAllViewModel = koinViewModel()
) {
    LaunchedEffect(sectionId) {
        viewModel.init(sectionId = sectionId, title = title)
    }

    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    val gridState = rememberLazyGridState()

    val shouldLoadMore by remember {
        derivedStateOf {
            val lastVisible = gridState.layoutInfo.visibleItemsInfo.lastOrNull()?.index ?: 0
            val total = gridState.layoutInfo.totalItemsCount
            total > 0 && lastVisible >= total - 4
        }
    }

    LaunchedEffect(shouldLoadMore) {
        if (shouldLoadMore) {
            viewModel.loadNextPage()
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        KMovieTopBar(
            title = uiState.title.ifEmpty { title },
            onBackClick = onBackClick,
            backgroundBrush = null,
            backgroundColor = MaterialTheme.colorScheme.background,
            contentColor = MaterialTheme.colorScheme.onBackground
        )

        when {
            uiState.isLoading && uiState.items.isEmpty() -> {
                SectionSeeAllSkeleton()
            }

            uiState.errorMessage != null && uiState.items.isEmpty() -> {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = uiState.errorMessage ?: "Something went wrong",
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            style = MaterialTheme.typography.bodyMedium
                        )
                        Spacer(modifier = Modifier.height(12.dp))
                        Button(onClick = { viewModel.retry() }) {
                            Text("Retry")
                        }
                    }
                }
            }

            else -> {
                val isCollectionSection = uiState.sectionType == "collection_carousel" || sectionId == "collections"
                LazyVerticalGrid(
                    state = gridState,
                    columns = GridCells.Adaptive(minSize = if (isCollectionSection) 220.dp else 112.dp),
                    contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalArrangement = Arrangement.spacedBy(16.dp),
                    modifier = Modifier.fillMaxSize()
                ) {
                    items(uiState.items, key = { it.id }) { item ->
                        if (isCollectionSection) {
                            CollectionCardItem(
                                collection = item,
                                onClick = { onCollectionClick(item.id, item.title) },
                                modifier = Modifier.fillMaxWidth()
                            )
                        } else {
                            MovieCardItem(
                                movie = item,
                                onMovieClick = onMovieClick,
                                modifier = Modifier.fillMaxWidth()
                            )
                        }
                    }

                    if (uiState.isLoadingMore) {
                        items(3) {
                            SectionSeeAllCardSkeleton()
                        }
                    }
                }
            }
        }
    }
}

