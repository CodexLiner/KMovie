package me.meenagopal24.kmovie.feature.home.details

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.basicMarquee
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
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
import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Audiotrack
import androidx.compose.material.icons.filled.Bookmark
import androidx.compose.material.icons.filled.BookmarkBorder
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.Hd
import androidx.compose.material.icons.filled.KeyboardArrowDown
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Replay
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Subtitles
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import coil3.compose.AsyncImage
import dev.chrisbanes.haze.hazeSource
import dev.chrisbanes.haze.rememberHazeState
import me.meenagopal24.kmovie.common.utils.GlobalUiManager
import me.meenagopal24.kmovie.common.utils.ShareHelper
import me.meenagopal24.kmovie.core.designsystem.components.BadgeChip
import me.meenagopal24.kmovie.core.designsystem.components.DynamicGradientContainer
import me.meenagopal24.kmovie.core.designsystem.components.KMovieDropdownMenu
import me.meenagopal24.kmovie.core.designsystem.components.KMovieTopBar
import me.meenagopal24.kmovie.core.designsystem.components.KMovieTopBarBackdrop
import me.meenagopal24.kmovie.core.designsystem.components.MovieSectionRow
import me.meenagopal24.kmovie.core.network.models.NetworkClientConfig
import me.meenagopal24.kmovie.domain.movie.models.CastMember
import me.meenagopal24.kmovie.domain.movie.models.EpisodeInfo
import me.meenagopal24.kmovie.domain.movie.models.MovieDetailsData
import me.meenagopal24.kmovie.domain.movie.models.MovieMedia
import me.meenagopal24.kmovie.domain.movie.models.SeasonInfo
import me.meenagopal24.kmovie.feature.home.details.components.MovieDetailsSkeleton
import me.meenagopal24.kmovie.resources.Res
import me.meenagopal24.kmovie.resources.add_to_watchlist
import me.meenagopal24.kmovie.resources.audio_label
import me.meenagopal24.kmovie.resources.cast_and_crew
import me.meenagopal24.kmovie.resources.director_prefix
import me.meenagopal24.kmovie.resources.failed_to_load_details
import me.meenagopal24.kmovie.resources.in_watchlist
import me.meenagopal24.kmovie.resources.more
import me.meenagopal24.kmovie.resources.more_like_this
import me.meenagopal24.kmovie.resources.oops
import me.meenagopal24.kmovie.resources.play_movie
import me.meenagopal24.kmovie.resources.play_series
import me.meenagopal24.kmovie.resources.qualities_label
import me.meenagopal24.kmovie.resources.restart
import me.meenagopal24.kmovie.resources.resume_playback
import me.meenagopal24.kmovie.resources.retry
import me.meenagopal24.kmovie.resources.share
import me.meenagopal24.kmovie.resources.share_chooser_title
import me.meenagopal24.kmovie.resources.share_movie_text
import me.meenagopal24.kmovie.resources.subtitles_label
import me.meenagopal24.kmovie.resources.trailer_label
import me.meenagopal24.kmovie.resources.writers_prefix
import org.jetbrains.compose.resources.stringResource
import org.koin.compose.koinInject
import org.koin.compose.viewmodel.koinViewModel

@Composable
fun MovieDetailsScreen(
    movieId: String,
    onBackClick: () -> Unit,
    onMovieClick: (String) -> Unit = {},
    onPersonClick: (personId: String, name: String) -> Unit = { _, _ -> },
    onGenreClick: (genreId: String, name: String) -> Unit = { _, _ -> },
    onPlayClick: (movieId: String, title: String, episodeId: String?) -> Unit = { _, _, _ -> },
    onTrailerClick: (movieId: String, title: String, videoUrl: String) -> Unit = { _, _, _ -> },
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
                    val details = uiState.details
                    val movieTitle = details?.movie?.title ?: "Movie"
                    val isSeries = details?.movie?.isSeries == true || details?.hasSeasons == true
                    if (isSeries) {
                        val wp = details?.userState?.watchProgress
                        val resumeEpId = wp?.episodeId?.takeIf { it.isNotBlank() }
                        val allEpisodes = details?.seasons.orEmpty().flatMap { it.episodes }
                        val targetEp = if (resumeEpId != null) {
                            allEpisodes.firstOrNull { it.id == resumeEpId }
                        } else {
                            allEpisodes.firstOrNull { it.playbackAvailable } ?: allEpisodes.firstOrNull()
                        }
                        val epId = resumeEpId ?: targetEp?.id
                        val epTitle = targetEp?.title ?: wp?.episodeTitle
                        val displayTitle = if (!epTitle.isNullOrBlank()) "$movieTitle — $epTitle" else movieTitle
                        onPlayClick(effect.movieId, displayTitle, epId)
                    } else {
                        onPlayClick(effect.movieId, movieTitle, null)
                    }
                }
                is MovieDetailsUiEffect.PlayMediaFromStart -> {
                    val details = uiState.details
                    val movieTitle = details?.movie?.title ?: "Movie"
                    val isSeries = details?.movie?.isSeries == true || details?.hasSeasons == true
                    if (isSeries) {
                        val allEpisodes = details?.seasons.orEmpty().flatMap { it.episodes }
                        val firstEp = allEpisodes.firstOrNull { it.playbackAvailable } ?: allEpisodes.firstOrNull()
                        val displayTitle = if (firstEp != null && firstEp.title.isNotBlank()) {
                            "$movieTitle — ${firstEp.title}"
                        } else movieTitle
                        onPlayClick(effect.movieId, displayTitle, firstEp?.id)
                    } else {
                        onPlayClick(effect.movieId, movieTitle, null)
                    }
                }
            }
        }
    }

    val movieSeed = uiState.details?.fullBackdropUrl(NetworkClientConfig.baseUrl) ?: uiState.details?.movie?.title ?: movieId
    val scrollState = rememberScrollState()
    val hazeState = rememberHazeState()
    val titleThresholdPx = with(LocalDensity.current) { 260.dp.roundToPx() }
    val isScrolled by remember {
        derivedStateOf { scrollState.value > 40 }
    }
    val showTopBarTitle by remember(titleThresholdPx) {
        derivedStateOf { scrollState.value > titleThresholdPx }
    }

    DynamicGradientContainer(
        seedKey = movieSeed,
        enabled = !uiState.isLoading && uiState.details != null,
        modifier = Modifier.fillMaxSize()
    ) {
        PullToRefreshBox(
            isRefreshing = uiState.isRefreshing,
            onRefresh = { viewModel.onEvent(MovieDetailsUiEvent.RefreshDetails(movieId)) },
            modifier = Modifier.fillMaxSize()
        ) {
            when {
                uiState.isLoading -> MovieDetailsSkeleton()

                uiState.isError -> MovieDetailsErrorView(
                    message = uiState.errorMessage ?: stringResource(Res.string.failed_to_load_details),
                    onRetry = { viewModel.onEvent(MovieDetailsUiEvent.LoadDetails(movieId)) }
                )

                uiState.details != null -> MovieDetailsContent(
                    details = uiState.details!!,
                    isInWatchlist = uiState.isInWatchlist,
                    isLiked = uiState.isLiked,
                    onEvent = viewModel::onEvent,
                    onPersonClick = onPersonClick,
                    onGenreClick = onGenreClick,
                    onPlayClick = onPlayClick,
                    onTrailerClick = onTrailerClick,
                    scrollState = scrollState,
                    modifier = Modifier.hazeSource(state = hazeState)
                )
            }
        }

        KMovieTopBarBackdrop(
            hazeState = hazeState,
            isScrolled = isScrolled,
            modifier = Modifier.align(Alignment.TopCenter)
        )

        KMovieTopBar(
            title = if (showTopBarTitle) uiState.details?.movie?.title else null,
            onBackClick = onBackClick,
            backgroundBrush = null,
            backgroundColor = Color.Transparent,
            modifier = Modifier.align(Alignment.TopCenter)
        )
    }
}

@Composable
fun MovieDetailsContent(
    details: MovieDetailsData,
    isInWatchlist: Boolean,
    isLiked: Boolean,
    onEvent: (MovieDetailsUiEvent) -> Unit,
    onPersonClick: (personId: String, name: String) -> Unit = { _, _ -> },
    onGenreClick: (genreId: String, name: String) -> Unit = { _, _ -> },
    onPlayClick: (movieId: String, title: String, episodeId: String?) -> Unit = { _, _, _ -> },
    onTrailerClick: (movieId: String, title: String, videoUrl: String) -> Unit = { _, _, _ -> },
    scrollState: ScrollState = rememberScrollState(),
    modifier: Modifier = Modifier
) {
    val movie = details.movie
    val userState = details.userState
    val watchProgress = userState?.watchProgress
    val isResumable = userState?.isCurrentlyWatching == true || (watchProgress?.positionSeconds ?: 0L) > 0L

    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(scrollState)
    ) {
        UpperMovieDetailsHeader(
            details = details,
            onGenreClick = onGenreClick,
            modifier = Modifier.fillMaxWidth()
        )

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Button(
                onClick = { onEvent(MovieDetailsUiEvent.PlayMovie) },
                modifier = Modifier
                    .weight(1f)
                    .height(48.dp),
                shape = RoundedCornerShape(24.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = Color.White,
                    contentColor = Color.Black
                )
            ) {
                Icon(
                    imageVector = Icons.Default.PlayArrow,
                    contentDescription = null,
                    tint = Color.Black,
                    modifier = Modifier.size(22.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                val resumeEpLabel = watchProgress?.let { wp ->
                    if (wp.seasonNumber != null && wp.episodeNumber != null) {
                        "S${wp.seasonNumber} E${wp.episodeNumber}"
                    } else null
                }
                val playButtonText = when {
                    isResumable && resumeEpLabel != null -> "Resume $resumeEpLabel"
                    isResumable -> stringResource(Res.string.resume_playback)
                    movie.isSeries || details.hasSeasons -> stringResource(Res.string.play_series)
                    else -> stringResource(Res.string.play_movie)
                }

                Text(
                    text = playButtonText,
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                    color = Color.Black
                )
            }

            if (isResumable) {
                IconButton(
                    onClick = { onEvent(MovieDetailsUiEvent.PlayMovieFromStart) },
                    modifier = Modifier
                        .size(48.dp)
                        .clip(CircleShape)
                        .background(Color.White.copy(alpha = 0.15f))
                ) {
                    Icon(
                        imageVector = Icons.Default.Replay,
                        contentDescription = stringResource(Res.string.restart),
                        tint = Color.White,
                        modifier = Modifier.size(22.dp)
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(4.dp))

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically
        ) {
            ActionDockButton(
                icon = if (isInWatchlist) Icons.Default.Bookmark else Icons.Default.BookmarkBorder,
                label = if (isInWatchlist) stringResource(Res.string.in_watchlist) else stringResource(Res.string.add_to_watchlist),
                isHighlighted = isInWatchlist,
                onClick = { onEvent(MovieDetailsUiEvent.ToggleWatchlist) },
                modifier = Modifier.padding(horizontal = 12.dp)
            )

            ActionDockButton(
                icon = if (isLiked) Icons.Default.Favorite else Icons.Default.FavoriteBorder,
                label = if (isLiked) "Liked" else "Like",
                isHighlighted = isLiked,
                onClick = { onEvent(MovieDetailsUiEvent.ToggleLike) },
                modifier = Modifier.padding(horizontal = 12.dp)
            )

            val trailer = details.media?.trailers?.firstOrNull { !it.fullStreamUrl(NetworkClientConfig.baseUrl).isNullOrBlank() }
                ?: details.media?.trailers?.firstOrNull()
            val trailerUrl = trailer?.fullStreamUrl(NetworkClientConfig.baseUrl)
            if (!trailerUrl.isNullOrBlank()) {
                val trailerTitle = "${movie.title} — ${trailer.title.ifBlank { stringResource(Res.string.trailer_label) }}"
                ActionDockButton(
                    icon = Icons.Default.PlayArrow,
                    label = stringResource(Res.string.trailer_label),
                    onClick = { onTrailerClick(movie.id, trailerTitle, trailerUrl) },
                    modifier = Modifier.padding(horizontal = 12.dp)
                )
            }

            val shareText = stringResource(Res.string.share_movie_text, movie.title)
            val shareChooserTitle = stringResource(Res.string.share_chooser_title)
            ActionDockButton(
                icon = Icons.Default.Share,
                label = stringResource(Res.string.share),
                onClick = { ShareHelper.shareText(shareText, shareChooserTitle) },
                modifier = Modifier.padding(horizontal = 12.dp)
            )
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp)
        ) {
            movie.overview?.takeIf { it.isNotBlank() }?.let { overviewText ->
                MovieDetailsOverviewSection(overview = overviewText)
            }

            if (details.hasSeasons) {
                MovieDetailsSeasonsSection(
                    seasons = details.seasons,
                    onEpisodeClick = { episodeId, episodeTitle ->
                        onPlayClick(details.movie.id, "${details.movie.title} — $episodeTitle", episodeId)
                    }
                )
            }

            if (!movie.director.isNullOrBlank() || movie.writers.isNotEmpty()) {
                MovieDetailsCrewSection(
                    director = movie.director,
                    writers = movie.writers,
                    onDirectorClick = { directorName ->
                        onPersonClick(directorName, directorName)
                    }
                )
            }

            details.media?.let { media ->
                MovieDetailsTechnicalSpecsCard(media = media)
            }

            details.cast.takeIf { it.isNotEmpty() }?.let { castList ->
                MovieDetailsCastSection(
                    cast = castList,
                    onPersonClick = onPersonClick
                )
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
private fun UpperMovieDetailsHeader(
    details: MovieDetailsData,
    onGenreClick: (genreId: String, name: String) -> Unit = { _, _ -> },
    modifier: Modifier = Modifier
) {
    val movie = details.movie
    val imageUrl = details.fullBackdropUrl(NetworkClientConfig.baseUrl) ?: details.fullPosterUrl(NetworkClientConfig.baseUrl)

    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(420.dp)
            .background(MaterialTheme.colorScheme.surfaceVariant)
    ) {
        if (!imageUrl.isNullOrBlank()) {
            AsyncImage(
                model = imageUrl,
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
                            Color.Black.copy(alpha = 0.35f),
                            Color.Transparent,
                            Color.Black.copy(alpha = 0.75f),
                            MaterialTheme.colorScheme.background
                        )
                    )
                )
        )

        Column(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 14.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = movie.title,
                style = MaterialTheme.typography.headlineMedium.copy(
                    fontWeight = FontWeight.Bold
                ),
                color = Color.White,
                textAlign = TextAlign.Center
            )

            movie.originalTitle?.takeIf { it.isNotBlank() && it != movie.title }?.let { originalTitle ->
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = originalTitle,
                    style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.SemiBold),
                    color = MaterialTheme.colorScheme.primary,
                    textAlign = TextAlign.Center
                )
            }

            Spacer(modifier = Modifier.height(6.dp))

            val metaParts = listOfNotNull(
                details.displayYear.takeIf { it.isNotEmpty() },
                details.formattedRuntime.takeIf { it.isNotEmpty() }
            )

            if (metaParts.isNotEmpty()) {
                Text(
                    text = metaParts.joinToString(" • "),
                    style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.Medium),
                    color = Color.White.copy(alpha = 0.8f),
                    textAlign = TextAlign.Center
                )
            }

            if (movie.genres.isNotEmpty()) {
                Spacer(modifier = Modifier.height(8.dp))
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    movie.genres.take(3).forEach { genre ->
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(16.dp))
                                .background(Color.White.copy(alpha = 0.12f))
                                .border(1.dp, Color.White.copy(alpha = 0.2f), RoundedCornerShape(16.dp))
                                .clickable { onGenreClick(genre.id?.toString() ?: genre.name, genre.name) }
                                .padding(horizontal = 10.dp, vertical = 4.dp)
                        ) {
                            Text(
                                text = genre.name,
                                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Medium),
                                color = Color.White
                            )
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(8.dp))

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                details.displayRating.takeIf { it.isNotEmpty() }?.let { rating ->
                    BadgeChip(text = rating, isHighlight = true)
                }
                BadgeChip(text = details.qualityBadge)
                BadgeChip(text = details.contentRating)
            }
        }
    }
}

@Composable
private fun ActionDockButton(
    icon: ImageVector,
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    isHighlighted: Boolean = false
) {
    Column(
        modifier = modifier
            .clickable { onClick() }
            .padding(vertical = 4.dp, horizontal = 4.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Box(
            modifier = Modifier
                .size(44.dp)
                .clip(CircleShape)
                .background(if (isHighlighted) MaterialTheme.colorScheme.primary.copy(alpha = 0.25f) else Color.White.copy(alpha = 0.1f)),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                imageVector = icon,
                contentDescription = label,
                tint = if (isHighlighted) MaterialTheme.colorScheme.primary else Color.White.copy(alpha = 0.9f),
                modifier = Modifier.size(20.dp)
            )
        }
        Spacer(modifier = Modifier.height(6.dp))
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp),
            color = Color.White.copy(alpha = 0.7f),
            textAlign = TextAlign.Center
        )
    }
}

@Composable
private fun MovieDetailsOverviewSection(
    overview: String,
    modifier: Modifier = Modifier
) {
    Column(modifier = modifier.fillMaxWidth()) {
        Spacer(modifier = Modifier.height(16.dp))
        Text(
            text = overview,
            style = MaterialTheme.typography.bodySmall.copy(lineHeight = 20.sp),
            color = Color.White.copy(alpha = 0.86f)
        )
    }
}

@Composable
private fun MovieDetailsCrewSection(
    director: String?,
    writers: List<String>,
    onDirectorClick: (String) -> Unit = {},
    modifier: Modifier = Modifier
) {
    Column(modifier = modifier.fillMaxWidth()) {
        Spacer(modifier = Modifier.height(10.dp))
        director?.takeIf { it.isNotBlank() }?.let { directorName ->
            Text(
                text = stringResource(Res.string.director_prefix, directorName),
                style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.SemiBold),
                color = MaterialTheme.colorScheme.primary,
                modifier = Modifier.clickable { onDirectorClick(directorName) }
            )
        }
        writers.takeIf { it.isNotEmpty() }?.let { writersList ->
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = stringResource(Res.string.writers_prefix, writersList.joinToString(", ")),
                style = MaterialTheme.typography.labelSmall,
                color = Color.White.copy(alpha = 0.72f)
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
                            text = stringResource(Res.string.audio_label),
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
                            text = stringResource(Res.string.qualities_label),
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
                            text = stringResource(Res.string.subtitles_label),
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
    onPersonClick: (personId: String, name: String) -> Unit = { _, _ -> },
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
                CastItem(
                    cast = castMember,
                    onClick = { onPersonClick(castMember.id ?: castMember.name, castMember.name) }
                )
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
            text = stringResource(Res.string.oops),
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
                text = stringResource(Res.string.retry),
                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp)
            )
        }
    }
}

@Composable
private fun CastItem(
    cast: CastMember,
    onClick: () -> Unit = {},
    modifier: Modifier = Modifier
) {
    val profileUrl = cast.fullProfileUrl(NetworkClientConfig.baseUrl)

    Column(
        modifier = modifier
            .width(92.dp)
            .clickable { onClick() },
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

@Composable
private fun MovieDetailsSeasonsSection(
    seasons: List<SeasonInfo>,
    onEpisodeClick: (episodeId: String, title: String) -> Unit,
    modifier: Modifier = Modifier
) {
    if (seasons.isEmpty()) return

    var selectedSeasonIndex by remember { mutableStateOf(0) }
    val activeSeason = seasons.getOrNull(selectedSeasonIndex) ?: seasons.first()

    Column(modifier = modifier.fillMaxWidth()) {
        Spacer(modifier = Modifier.height(20.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "Episodes",
                style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold),
                color = MaterialTheme.colorScheme.onBackground
            )

            if (seasons.size > 1) {
                var showSeasonMenu by remember { mutableStateOf(false) }
                Box {
                    Surface(
                        onClick = { showSeasonMenu = true },
                        shape = RoundedCornerShape(8.dp),
                        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.6f),
                        border = BorderStroke(1.dp, Color.White.copy(alpha = 0.15f))
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                        ) {
                            Text(
                                text = activeSeason.title,
                                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold),
                                color = MaterialTheme.colorScheme.onBackground
                            )
                            Spacer(modifier = Modifier.width(4.dp))
                            Icon(
                                imageVector = Icons.Default.KeyboardArrowDown,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.onBackground,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                    }

                    KMovieDropdownMenu(
                        expanded = showSeasonMenu,
                        onDismissRequest = { showSeasonMenu = false },
                        items = seasons,
                        selectedItem = activeSeason,
                        itemLabel = { it.title },
                        onItemSelected = { season ->
                            val index = seasons.indexOf(season)
                            if (index >= 0) selectedSeasonIndex = index
                            showSeasonMenu = false
                        }
                    )
                }
            } else {
                Text(
                    text = activeSeason.title,
                    style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                    color = MaterialTheme.colorScheme.primary
                )
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            activeSeason.episodes.forEachIndexed { index, episode ->
                if (index > 0) {
                    HorizontalDivider(
                        color = Color.White.copy(alpha = 0.08f),
                        thickness = 1.dp
                    )
                }
                EpisodeItemCard(
                    episode = episode,
                    onEpisodeClick = { onEpisodeClick(episode.id, episode.title) }
                )
            }
        }
    }
}

@Composable
private fun EpisodeItemCard(
    episode: EpisodeInfo,
    onEpisodeClick: () -> Unit
) {
    val stillUrl = episode.fullStillUrl(NetworkClientConfig.baseUrl)

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .clickable { onEpisodeClick() }
            .padding(vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Box(
            modifier = Modifier
                .width(135.dp)
                .height(78.dp)
                .clip(RoundedCornerShape(12.dp))
                .border(1.dp, Color.White.copy(alpha = 0.12f), RoundedCornerShape(12.dp))
                .background(MaterialTheme.colorScheme.surfaceVariant)
        ) {
            if (!stillUrl.isNullOrBlank()) {
                AsyncImage(
                    model = stillUrl,
                    contentDescription = episode.title,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
            } else {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(
                            Brush.verticalGradient(
                                colors = listOf(
                                    MaterialTheme.colorScheme.surfaceVariant,
                                    MaterialTheme.colorScheme.background
                                )
                            )
                        ),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = "E${episode.episodeNumber}",
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }

            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(
                        Brush.verticalGradient(
                            colors = listOf(
                                Color.Transparent,
                                Color.Black.copy(alpha = 0.5f)
                            )
                        )
                    )
            )

            Box(
                modifier = Modifier
                    .size(34.dp)
                    .align(Alignment.Center)
                    .clip(CircleShape)
                    .background(Color.Black.copy(alpha = 0.55f))
                    .border(1.dp, Color.White.copy(alpha = 0.5f), CircleShape),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Default.PlayArrow,
                    contentDescription = "Play",
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(20.dp)
                )
            }

            if (episode.formattedRuntime.isNotEmpty()) {
                Box(
                    modifier = Modifier
                        .align(Alignment.BottomEnd)
                        .padding(4.dp)
                        .clip(RoundedCornerShape(4.dp))
                        .background(Color.Black.copy(alpha = 0.8f))
                        .padding(horizontal = 4.dp, vertical = 1.dp)
                ) {
                    Text(
                        text = episode.formattedRuntime,
                        style = MaterialTheme.typography.labelSmall.copy(
                            fontWeight = FontWeight.Bold,
                            fontSize = 9.sp
                        ),
                        color = Color.White
                    )
                }
            }
        }

        Spacer(modifier = Modifier.width(14.dp))

        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = "${episode.episodeNumber}. ${episode.title}",
                style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Bold),
                color = MaterialTheme.colorScheme.onBackground,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )

            val airDateStr = episode.airDate
            if (!airDateStr.isNullOrBlank()) {
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = airDateStr,
                    style = MaterialTheme.typography.labelSmall.copy(fontSize = 11.sp),
                    color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.6f)
                )
            }

            episode.overview?.takeIf { it.isNotBlank() }?.let { overview ->
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = overview,
                    style = MaterialTheme.typography.bodySmall.copy(
                        fontSize = 12.sp,
                        lineHeight = 16.sp
                    ),
                    color = Color.White.copy(alpha = 0.75f),
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
    }
}
