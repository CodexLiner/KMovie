package me.meenagopal24.kmovie.feature.player

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import coil3.compose.AsyncImage
import me.meenagopal24.kmovie.common.utils.GlobalUiManager
import me.meenagopal24.kmovie.core.network.models.NetworkClientConfig
import me.meenagopal24.kmovie.feature.player.components.CustomOttPlayerControls
import me.meenagopal24.kmovie.feature.player.components.VideoPlayerSurface
import org.koin.compose.koinInject
import org.koin.compose.viewmodel.koinViewModel

@Composable
fun PlayerScreen(
    movieId: String,
    episodeId: String? = null,
    title: String = "",
    videoUrl: String = "",
    startPositionMs: Long? = null,
    onBackClick: () -> Unit = {},
    onSignInClick: () -> Unit = {},
    viewModel: PlayerViewModel = koinViewModel()
) {
    val globalUiManager: GlobalUiManager = koinInject()
    val gestureController = rememberPlayerGestureController()
    val orientationController = rememberPlayerOrientationController(
        onSystemBack = { viewModel.onEvent(PlayerUiEvent.OnBackClick) }
    )

    LaunchedEffect(movieId, episodeId, videoUrl) {
        viewModel.initPlayer(
            movieId = movieId,
            episodeId = episodeId,
            title = title,
            videoUrl = videoUrl,
            startPositionMs = startPositionMs
        )
    }

    val uiState by viewModel.uiState.collectAsStateWithLifecycle()

    LaunchedEffect(viewModel) {
        viewModel.uiEffect.collect { effect ->
            when (effect) {
                PlayerUiEffect.NavigateBack -> orientationController.exitToPortrait(onBackClick)
                PlayerUiEffect.NavigateToLogin -> orientationController.exitToPortrait(onSignInClick)
                is PlayerUiEffect.ShowToast -> globalUiManager.showToast(effect.message)
            }
        }
    }

    val backdropUrl = uiState.details?.fullBackdropUrl(NetworkClientConfig.baseUrl)
        ?: uiState.details?.fullPosterUrl(NetworkClientConfig.baseUrl)

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.Black)
    ) {
        if (!backdropUrl.isNullOrBlank() && (!orientationController.isLandscapeReady || uiState.isLoading)) {
            AsyncImage(
                model = backdropUrl,
                contentDescription = null,
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize()
            )
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color.Black.copy(alpha = 0.55f))
            )
        }

        if (orientationController.isLandscapeReady || orientationController.isExiting) {
            VideoPlayerSurface(
                videoUrl = uiState.videoUrl,
                isPlaying = uiState.isPlaying && !orientationController.isExiting,
                isMuted = uiState.isMuted,
                playbackSpeed = uiState.playbackSpeed,
                aspectRatioMode = uiState.aspectRatioMode,
                selectedAudioTrack = uiState.selectedAudioTrack,
                selectedSubtitleTrack = uiState.selectedSubtitleTrack,
                currentPositionMs = uiState.currentPositionMs,
                seekToPositionMs = uiState.seekToPositionMs,
                adTagUrl = uiState.adTagUrl,
                adConfig = uiState.adConfig,
                onSeekHandled = {
                    viewModel.onEvent(PlayerUiEvent.OnSeekHandled)
                },
                onBufferingChanged = { isBuffering ->
                    viewModel.onEvent(PlayerUiEvent.OnBufferingChanged(isBuffering))
                },
                onAdStateChanged = { isAd ->
                    viewModel.onEvent(PlayerUiEvent.OnAdStateChanged(isAd))
                },
                onProgressUpdate = { currentMs, totalMs ->
                    viewModel.onEvent(PlayerUiEvent.UpdateProgress(currentMs, totalMs))
                },
                onTracksDiscovered = { audio, subs ->
                    viewModel.onEvent(PlayerUiEvent.OnTracksDiscovered(audio, subs))
                },
                onPlaybackEnded = {
                    viewModel.onEvent(PlayerUiEvent.OnPlaybackEnded)
                },
                modifier = Modifier.fillMaxSize()
            )
        }

        if (orientationController.isLandscapeReady && !uiState.isAdPlaying) {
            CustomOttPlayerControls(
                uiState = uiState,
                onEvent = viewModel::onEvent,
                initialBrightness = gestureController.initialBrightness,
                initialVolume = gestureController.initialVolume,
                onBrightnessChange = gestureController.onBrightnessChange,
                onVolumeChange = gestureController.onVolumeChange,
                modifier = Modifier.fillMaxSize()
            )
        } else if (!orientationController.isLandscapeReady && !orientationController.isExiting) {
            CircularProgressIndicator(
                color = MaterialTheme.colorScheme.primary,
                modifier = Modifier.align(Alignment.Center)
            )
        }
    }
}
