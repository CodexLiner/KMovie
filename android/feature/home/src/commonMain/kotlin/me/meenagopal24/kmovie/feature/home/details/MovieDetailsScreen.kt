package me.meenagopal24.kmovie.feature.home.details

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.basicMarquee
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Audiotrack
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Hd
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Subtitles
import androidx.compose.material3.AssistChip
import androidx.compose.material3.AssistChipDefaults
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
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
import me.meenagopal24.kmovie.core.designsystem.components.BadgeChip
import me.meenagopal24.kmovie.core.designsystem.components.KMovieTopBar
import me.meenagopal24.kmovie.core.designsystem.components.MovieSectionRow
import me.meenagopal24.kmovie.core.network.models.NetworkClientConfig
import me.meenagopal24.kmovie.domain.movie.models.CastMember
import me.meenagopal24.kmovie.domain.movie.models.MovieDetailsData
import me.meenagopal24.kmovie.domain.movie.models.MovieMedia
import me.meenagopal24.kmovie.feature.home.details.components.MovieDetailsSkeleton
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
    onPlayClick: (String, String) -> Unit = { _, _ -> },
    viewModel: MovieDetailsViewModel = koinViewModel()
) {
    val globalUiManager: GlobalUiManager = koinInject()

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
                    val title = uiState.details?.movie?.title ?: "Movie"
                    onPlayClick(effect.movieId, title)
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
            uiState.isLoading -> MovieDetailsSkeleton()

            uiState.isError -> MovieDetailsErrorView(
                message = uiState.errorMessage ?: "Failed to load movie details",
                onRetry = { viewModel.onEvent(MovieDetailsUiEvent.LoadDetails(movieId)) }
            )

            uiState.details != null -> MovieDetailsContent(
                details = uiState.details!!,
                isInWatchlist = uiState.isInWatchlist,
                onEvent = viewModel::onEvent
            )
        }

        KMovieTopBar(
            onBackClick = onBackClick,
            modifier = Modifier.align(Alignment.TopCenter)
        )
    }
}

@Composable
fun MovieDetailsContent(
    details: MovieDetailsData,
    isInWatchlist: Boolean,
    onEvent: (MovieDetailsUiEvent) -> Unit,
    modifier: Modifier = Modifier
) {
    val movie = details.movie

    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
    ) {
        MovieDetailsHeroBackdrop(
            backdropUrl = details.fullBackdropUrl(NetworkClientConfig.baseUrl),
            posterUrl = details.fullPosterUrl(NetworkClientConfig.baseUrl),
            title = movie.title
        )

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp)
        ) {
            MovieDetailsHeaderSection(details = details)

            MovieDetailsGenresSection(details = details)

            Spacer(modifier = Modifier.height(18.dp))

            MovieDetailsActionButtons(
                isInWatchlist = isInWatchlist,
                onEvent = onEvent
            )

            movie.overview?.takeIf { it.isNotBlank() }?.let { overviewText ->
                MovieDetailsOverviewSection(overview = overviewText)
            }

            if (!movie.director.isNullOrBlank() || movie.writers.isNotEmpty()) {
                MovieDetailsCrewSection(
                    director = movie.director,
                    writers = movie.writers
                )
            }

            details.media?.let { media ->
                MovieDetailsTechnicalSpecsCard(media = media)
            }

            details.cast.takeIf { it.isNotEmpty() }?.let { castList ->
                MovieDetailsCastSection(cast = castList)
            }
        }

        Spacer(modifier = Modifier.height(20.dp))

        MovieDetailsRelatedSections(
            details = details,
            onEvent = onEvent
        )

        Spacer(modifier = Modifier.height(36.dp))
    }
}

@Composable
private fun MovieDetailsHeroBackdrop(
    backdropUrl: String?,
    posterUrl: String?,
    title: String,
    modifier: Modifier = Modifier
) {
    val imageUrl = backdropUrl ?: posterUrl

    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(420.dp)
            .background(MaterialTheme.colorScheme.surfaceVariant)
    ) {
        imageUrl?.takeIf { it.isNotBlank() }?.let { url ->
            AsyncImage(
                model = url,
                contentDescription = title,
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
                            Color.Black.copy(alpha = 0.4f),
                            Color.Transparent,
                            MaterialTheme.colorScheme.background.copy(alpha = 0.85f),
                            MaterialTheme.colorScheme.background
                        )
                    )
                )
        )
    }
}

@Composable
private fun MovieDetailsHeaderSection(
    details: MovieDetailsData,
    modifier: Modifier = Modifier
) {
    val movie = details.movie

    Column(modifier = modifier.fillMaxWidth()) {
        Text(
            text = movie.title,
            style = MaterialTheme.typography.titleLarge.copy(
                fontWeight = FontWeight.Bold,
                letterSpacing = (-0.3).sp
            ),
            color = MaterialTheme.colorScheme.onBackground
        )

        movie.originalTitle?.takeIf { it.isNotBlank() && it != movie.title }?.let { originalTitle ->
            Spacer(modifier = Modifier.height(2.dp))
            Text(
                text = originalTitle,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.primary
            )
        }

        Spacer(modifier = Modifier.height(10.dp))

        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            details.displayRating.takeIf { it.isNotEmpty() }?.let { rating ->
                BadgeChip(text = rating, isHighlight = true)
            }
            BadgeChip(text = details.qualityBadge)
            BadgeChip(text = details.contentRating)
            details.formattedRuntime.takeIf { it.isNotEmpty() }?.let { runtime ->
                BadgeChip(text = runtime)
            }
            details.displayYear.takeIf { it.isNotEmpty() }?.let { year ->
                Text(
                    text = year,
                    style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.Medium),
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun MovieDetailsGenresSection(
    details: MovieDetailsData,
    modifier: Modifier = Modifier
) {
    val movie = details.movie
    if (movie.genres.isEmpty() && movie.categories.isEmpty()) return

    Column(modifier = modifier.fillMaxWidth()) {
        Spacer(modifier = Modifier.height(10.dp))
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
}

@Composable
private fun MovieDetailsActionButtons(
    isInWatchlist: Boolean,
    onEvent: (MovieDetailsUiEvent) -> Unit,
    modifier: Modifier = Modifier
) {
    Row(
        modifier = modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(10.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Button(
            onClick = { onEvent(MovieDetailsUiEvent.PlayMovie) },
            modifier = Modifier
                .weight(1f)
                .height(42.dp),
            shape = RoundedCornerShape(21.dp),
            colors = ButtonDefaults.buttonColors(
                containerColor = MaterialTheme.colorScheme.primary,
                contentColor = MaterialTheme.colorScheme.onPrimary
            )
        ) {
            Icon(
                imageVector = Icons.Default.PlayArrow,
                contentDescription = null,
                modifier = Modifier.size(18.dp)
            )
            Spacer(modifier = Modifier.width(6.dp))
            Text(
                text = stringResource(Res.string.play_movie),
                style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold)
            )
        }

        OutlinedButton(
            onClick = { onEvent(MovieDetailsUiEvent.ToggleWatchlist) },
            modifier = Modifier.size(42.dp),
            shape = CircleShape,
            contentPadding = PaddingValues(0.dp),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.5f)),
            colors = ButtonDefaults.outlinedButtonColors(
                contentColor = if (isInWatchlist) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onBackground
            )
        ) {
            Icon(
                imageVector = if (isInWatchlist) Icons.Default.Check else Icons.Default.Add,
                contentDescription = if (isInWatchlist) "In Watchlist" else stringResource(Res.string.add_to_watchlist),
                modifier = Modifier.size(20.dp)
            )
        }
    }
}

@Composable
private fun MovieDetailsOverviewSection(
    overview: String,
    modifier: Modifier = Modifier
) {
    Column(modifier = modifier.fillMaxWidth()) {
        Spacer(modifier = Modifier.height(20.dp))
        Text(
            text = stringResource(Res.string.overview),
            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
            color = MaterialTheme.colorScheme.onBackground
        )
        Spacer(modifier = Modifier.height(6.dp))
        Text(
            text = overview,
            style = MaterialTheme.typography.bodySmall.copy(lineHeight = 20.sp),
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
    }
}

@Composable
private fun MovieDetailsCrewSection(
    director: String?,
    writers: List<String>,
    modifier: Modifier = Modifier
) {
    Column(modifier = modifier.fillMaxWidth()) {
        Spacer(modifier = Modifier.height(14.dp))
        director?.takeIf { it.isNotBlank() }?.let { directorName ->
            Text(
                text = stringResource(Res.string.director_prefix, directorName),
                style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.SemiBold),
                color = MaterialTheme.colorScheme.onSurface
            )
        }
        writers.takeIf { it.isNotEmpty() }?.let { writersList ->
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "Writers: ${writersList.joinToString(", ")}",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}

@Composable
private fun MovieDetailsTechnicalSpecsCard(
    media: MovieMedia,
    modifier: Modifier = Modifier
) {
    val audioLangs = media.audioLanguages.map { it.label.ifEmpty { it.code } }.distinct()
    val subLangs = media.subtitleLanguages.map { it.label.ifEmpty { it.code } }.distinct()
    val qualities = media.streamingQualities

    if (audioLangs.isEmpty() && subLangs.isEmpty() && qualities.isEmpty()) return

    Column(modifier = modifier.fillMaxWidth()) {
        Spacer(modifier = Modifier.height(18.dp))
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            border = BorderStroke(1.dp, Color.White.copy(alpha = 0.1f)),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f))
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                if (audioLangs.isNotEmpty()) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Default.Audiotrack,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "Audio: ",
                            style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Text(
                            text = audioLangs.joinToString(", "),
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }

                if (qualities.isNotEmpty()) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Default.Hd,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "Qualities: ",
                            style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Text(
                            text = qualities.joinToString(", "),
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }

                if (subLangs.isNotEmpty()) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Default.Subtitles,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "Subtitles: ",
                            style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Text(
                            text = subLangs.joinToString(", "),
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun MovieDetailsCastSection(
    cast: List<CastMember>,
    modifier: Modifier = Modifier
) {
    Column(modifier = modifier.fillMaxWidth()) {
        Spacer(modifier = Modifier.height(20.dp))
        Text(
            text = stringResource(Res.string.cast_and_crew),
            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
            color = MaterialTheme.colorScheme.onBackground
        )
        Spacer(modifier = Modifier.height(12.dp))
        LazyRow(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
            items(
                items = cast,
                key = { castMember -> castMember.id ?: castMember.name }
            ) { castMember ->
                CastItem(cast = castMember)
            }
        }
    }
}

@Composable
private fun MovieDetailsRelatedSections(
    details: MovieDetailsData,
    onEvent: (MovieDetailsUiEvent) -> Unit,
    modifier: Modifier = Modifier
) {
    Column(modifier = modifier.fillMaxWidth()) {
        if (details.sections.isNotEmpty()) {
            details.sections.forEach { section ->
                section.items.takeIf { it.isNotEmpty() }?.let { items ->
                    MovieSectionRow(
                        title = section.title,
                        movies = items,
                        onMovieClick = { movieId ->
                            onEvent(MovieDetailsUiEvent.OnMovieClick(movieId))
                        }
                    )
                }
            }
        } else if (details.similar.isNotEmpty()) {
            MovieSectionRow(
                title = stringResource(Res.string.more_like_this),
                movies = details.similar.filter { it.id != details.movie.id },
                onMovieClick = { movieId ->
                    onEvent(MovieDetailsUiEvent.OnMovieClick(movieId))
                }
            )
        }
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
            text = "Oops!",
            style = MaterialTheme.typography.headlineMedium.copy(fontWeight = FontWeight.Bold),
            color = MaterialTheme.colorScheme.onBackground
        )
        Spacer(modifier = Modifier.height(8.dp))
        Text(
            text = message,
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
                text = "Retry",
                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp)
            )
        }
    }
}

@Composable
private fun CastItem(
    cast: CastMember,
    modifier: Modifier = Modifier
) {
    val profileUrl = cast.fullProfileUrl(NetworkClientConfig.baseUrl)

    Column(
        modifier = modifier.width(92.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Box(
            modifier = Modifier
                .size(56.dp)
                .clip(CircleShape)
                .background(MaterialTheme.colorScheme.surfaceVariant)
                .border(1.dp, Color.White.copy(alpha = 0.2f), CircleShape),
            contentAlignment = Alignment.Center
        ) {
            if (!profileUrl.isNullOrBlank()) {
                AsyncImage(
                    model = profileUrl,
                    contentDescription = cast.name,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
            } else {
                Text(
                    text = cast.name.take(1),
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                    color = MaterialTheme.colorScheme.primary
                )
            }
        }

        Spacer(modifier = Modifier.height(6.dp))

        Text(
            text = cast.name,
            style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
            color = MaterialTheme.colorScheme.onSurface,
            textAlign = TextAlign.Center,
            maxLines = 1,
            softWrap = false,
            modifier = Modifier.basicMarquee()
        )

        cast.displayCharacter.takeIf { it.isNotEmpty() }?.let { characterName ->
            Text(
                text = characterName,
                style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center,
                maxLines = 1,
                softWrap = false,
                modifier = Modifier.basicMarquee()
            )
        }
    }
}
