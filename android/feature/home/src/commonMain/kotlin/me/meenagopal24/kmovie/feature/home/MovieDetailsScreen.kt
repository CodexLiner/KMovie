package me.meenagopal24.kmovie.feature.home

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AssistChip
import androidx.compose.material3.AssistChipDefaults
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import coil3.compose.AsyncImage
import me.meenagopal24.kmovie.common.utils.GlobalUiManager
import me.meenagopal24.kmovie.core.designsystem.components.BackArrowIcon
import me.meenagopal24.kmovie.core.designsystem.components.BadgeChip
import me.meenagopal24.kmovie.core.designsystem.components.MovieSectionRow
import me.meenagopal24.kmovie.core.network.models.NetworkClientConfig
import me.meenagopal24.kmovie.domain.movie.models.CastMember
import me.meenagopal24.kmovie.domain.movie.models.MovieDetailsData
import me.meenagopal24.kmovie.feature.home.components.MovieDetailsSkeleton
import me.meenagopal24.kmovie.resources.Res
import me.meenagopal24.kmovie.resources.add_to_watchlist
import me.meenagopal24.kmovie.resources.cast_and_crew
import me.meenagopal24.kmovie.resources.director_prefix
import me.meenagopal24.kmovie.resources.more_like_this
import me.meenagopal24.kmovie.resources.overview
import me.meenagopal24.kmovie.resources.play_movie
import org.jetbrains.compose.resources.stringResource
import org.koin.compose.koinInject
import org.koin.compose.viewmodel.koinViewModel

@Composable
fun MovieDetailsScreen(
    movieId: String,
    onBackClick: () -> Unit,
    onMovieClick: (String) -> Unit = {},
    viewModel: MovieDetailsViewModel = koinViewModel(),
    globalUiManager: GlobalUiManager = koinInject()
) {
    LaunchedEffect(movieId) {
        viewModel.onEvent(MovieDetailsUiEvent.LoadDetails(movieId))
    }

    val uiState by viewModel.uiState.collectAsStateWithLifecycle()

    LaunchedEffect(viewModel) {
        viewModel.uiEffect.collect { effect ->
            when (effect) {
                is MovieDetailsUiEffect.NavigateToMovie -> onMovieClick(effect.movieId)
                is MovieDetailsUiEffect.ShowToast -> globalUiManager.showToast(effect.message)
                is MovieDetailsUiEffect.PlayMedia -> {
                    globalUiManager.showToast("Starting playback for movie...")
                }
            }
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        when {
            uiState.isLoading -> {
                MovieDetailsSkeleton()
            }

            uiState.errorMessage != null -> {
                MovieDetailsErrorView(
                    message = uiState.errorMessage ?: "Failed to load details",
                    onRetry = { viewModel.onEvent(MovieDetailsUiEvent.LoadDetails(movieId)) }
                )
            }

            uiState.details != null -> {
                MovieDetailsContent(
                    details = uiState.details!!,
                    isInWatchlist = uiState.isInWatchlist,
                    onEvent = viewModel::onEvent
                )
            }
        }

        // Floating Circular Back Button
        Box(
            modifier = Modifier
                .statusBarsPadding()
                .padding(start = 16.dp, top = 8.dp)
                .size(40.dp)
                .clip(CircleShape)
                .background(Color.Black.copy(alpha = 0.55f))
                .clickable { onBackClick() },
            contentAlignment = Alignment.Center
        ) {
            BackArrowIcon(
                modifier = Modifier.size(18.dp),
                color = Color.White
            )
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun MovieDetailsContent(
    details: MovieDetailsData,
    isInWatchlist: Boolean,
    onEvent: (MovieDetailsUiEvent) -> Unit
) {
    val movie = details.movie
    val backdropUrl = details.fullBackdropUrl(NetworkClientConfig.baseUrl)
    val originalTitle = movie.originalTitle
    val overview = movie.overview
    val director = movie.director

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
    ) {
        // Hero Backdrop Container
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(340.dp)
                .background(MaterialTheme.colorScheme.surfaceVariant)
        ) {
            if (!backdropUrl.isNullOrBlank()) {
                AsyncImage(
                    model = backdropUrl,
                    contentDescription = movie.title,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
            }
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(
                        Brush.verticalGradient(
                            colors = listOf(
                                Color.Transparent,
                                Color.Black.copy(alpha = 0.4f),
                                MaterialTheme.colorScheme.background.copy(alpha = 0.85f),
                                MaterialTheme.colorScheme.background
                            )
                        )
                    )
            )
        }

        // Details Body
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp)
        ) {
            Text(
                text = movie.title,
                style = MaterialTheme.typography.headlineLarge.copy(
                    fontWeight = FontWeight.ExtraBold,
                    letterSpacing = (-0.5).sp
                ),
                color = MaterialTheme.colorScheme.onBackground
            )

            if (!originalTitle.isNullOrBlank() && originalTitle != movie.title) {
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = originalTitle,
                    style = MaterialTheme.typography.bodyLarge,
                    color = MaterialTheme.colorScheme.primary
                )
            }

            Spacer(modifier = Modifier.height(12.dp))

            // Badges Bar
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                if (details.displayRating.isNotEmpty()) {
                    BadgeChip(text = details.displayRating, isHighlight = true)
                }
                BadgeChip(text = details.qualityBadge)
                BadgeChip(text = details.contentRating)
                if (details.formattedRuntime.isNotEmpty()) {
                    BadgeChip(text = details.formattedRuntime)
                }
                if (details.displayYear.isNotEmpty()) {
                    Text(
                        text = details.displayYear,
                        style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Medium),
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }

            // Genre & Category Tags
            if (movie.genres.isNotEmpty() || movie.categories.isNotEmpty()) {
                Spacer(modifier = Modifier.height(12.dp))
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    movie.genres.forEach { genre ->
                        AssistChip(
                            onClick = { },
                            label = { Text(genre.name, style = MaterialTheme.typography.labelSmall) },
                            colors = AssistChipDefaults.assistChipColors(
                                containerColor = MaterialTheme.colorScheme.surfaceVariant,
                                labelColor = MaterialTheme.colorScheme.onSurface
                            )
                        )
                    }
                    movie.categories.forEach { category ->
                        AssistChip(
                            onClick = { },
                            label = { Text(category.name, style = MaterialTheme.typography.labelSmall) },
                            colors = AssistChipDefaults.assistChipColors(
                                containerColor = MaterialTheme.colorScheme.primaryContainer,
                                labelColor = MaterialTheme.colorScheme.onPrimaryContainer
                            )
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(20.dp))

            // Action Buttons
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Button(
                    onClick = { onEvent(MovieDetailsUiEvent.PlayMovie) },
                    modifier = Modifier.weight(1f).height(50.dp),
                    shape = RoundedCornerShape(25.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = MaterialTheme.colorScheme.primary,
                        contentColor = MaterialTheme.colorScheme.onPrimary
                    )
                ) {
                    Text(
                        "▶ " + stringResource(Res.string.play_movie),
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold)
                    )
                }

                OutlinedButton(
                    onClick = { onEvent(MovieDetailsUiEvent.ToggleWatchlist) },
                    modifier = Modifier.height(50.dp),
                    shape = RoundedCornerShape(25.dp)
                ) {
                    Text(if (isInWatchlist) "✓ In Watchlist" else stringResource(Res.string.add_to_watchlist))
                }
            }

            // Overview Section
            if (!overview.isNullOrEmpty()) {
                Spacer(modifier = Modifier.height(24.dp))
                Text(
                    text = stringResource(Res.string.overview),
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.SemiBold),
                    color = MaterialTheme.colorScheme.onBackground
                )
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = overview,
                    style = MaterialTheme.typography.bodyMedium.copy(lineHeight = 22.sp),
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            // Crew Section
            if (!director.isNullOrEmpty() || movie.writers.isNotEmpty()) {
                Spacer(modifier = Modifier.height(16.dp))
                if (!director.isNullOrEmpty()) {
                    Text(
                        text = stringResource(Res.string.director_prefix, director),
                        style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Medium),
                        color = MaterialTheme.colorScheme.onSurface
                    )
                }
                if (movie.writers.isNotEmpty()) {
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "Writers: ${movie.writers.joinToString(", ")}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }

            // Media Technical Specifications Card
            val audioLangs = details.media?.audioLanguages.orEmpty().map { it.label.ifEmpty { it.code } }
            val subLangs = details.media?.subtitleLanguages.orEmpty()
            val qualities = details.media?.streamingQualities.orEmpty()

            if (audioLangs.isNotEmpty() || subLangs.isNotEmpty() || qualities.isNotEmpty()) {
                Spacer(modifier = Modifier.height(20.dp))
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp),
                    colors = CardDefaults.cardColors(
                        containerColor = MaterialTheme.colorScheme.surface
                    )
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        if (audioLangs.isNotEmpty()) {
                            Text(
                                text = "Audio: ${audioLangs.joinToString(", ")}",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurface
                            )
                        }
                        if (subLangs.isNotEmpty()) {
                            Text(
                                text = "Subtitles: ${subLangs.joinToString(", ")}",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        if (qualities.isNotEmpty()) {
                            Text(
                                text = "Qualities: ${qualities.joinToString(", ")}",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }

            // Cast & Crew Section
            if (details.cast.isNotEmpty()) {
                Spacer(modifier = Modifier.height(24.dp))
                Text(
                    text = stringResource(Res.string.cast_and_crew),
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.SemiBold),
                    color = MaterialTheme.colorScheme.onBackground
                )
                Spacer(modifier = Modifier.height(12.dp))
                LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    items(details.cast, key = { it.id ?: it.name }) { cast ->
                        CastItem(cast)
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(20.dp))

        // Related Movie Sections
        if (details.sections.isNotEmpty()) {
            details.sections.forEach { section ->
                if (section.items.isNotEmpty()) {
                    MovieSectionRow(
                        title = section.title,
                        movies = section.items,
                        onMovieClick = { movieId ->
                            onEvent(MovieDetailsUiEvent.OnMovieClick(movieId))
                        }
                    )
                }
            }
        } else if (details.similar.isNotEmpty()) {
            MovieSectionRow(
                title = stringResource(Res.string.more_like_this),
                movies = details.similar.filter { it.id != movie.id },
                onMovieClick = { movieId ->
                    onEvent(MovieDetailsUiEvent.OnMovieClick(movieId))
                }
            )
        }

        Spacer(modifier = Modifier.height(36.dp))
    }
}

@Composable
private fun MovieDetailsErrorView(
    message: String,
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
            text = message,
            style = MaterialTheme.typography.bodyLarge,
            color = MaterialTheme.colorScheme.error,
            textAlign = TextAlign.Center
        )
        Spacer(modifier = Modifier.height(16.dp))
        Button(
            onClick = onRetry,
            shape = RoundedCornerShape(24.dp)
        ) {
            Text("Retry")
        }
    }
}

@Composable
private fun CastItem(cast: CastMember) {
    val profileUrl = cast.fullProfileUrl(NetworkClientConfig.baseUrl)

    Card(
        shape = RoundedCornerShape(12.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
    ) {
        Row(
            modifier = Modifier.padding(10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            if (!profileUrl.isNullOrBlank()) {
                AsyncImage(
                    model = profileUrl,
                    contentDescription = cast.name,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .size(44.dp)
                        .clip(CircleShape)
                )
            } else {
                Box(
                    modifier = Modifier
                        .size(44.dp)
                        .clip(CircleShape)
                        .background(MaterialTheme.colorScheme.surfaceVariant),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = cast.name.take(1),
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }
            Spacer(modifier = Modifier.width(10.dp))
            Column {
                Text(
                    text = cast.name,
                    style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.Bold),
                    color = MaterialTheme.colorScheme.onSurface
                )
                if (cast.displayCharacter.isNotEmpty()) {
                    Text(
                        text = cast.displayCharacter,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
    }
}
