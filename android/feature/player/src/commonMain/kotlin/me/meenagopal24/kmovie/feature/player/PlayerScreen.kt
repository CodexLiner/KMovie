package me.meenagopal24.kmovie.feature.player

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import me.meenagopal24.kmovie.common.utils.GlobalUiManager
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
                PlayerUiEffect.NavigateBack -> onBackClick()
                PlayerUiEffect.NavigateToLogin -> onSignInClick()
                is PlayerUiEffect.ShowToast -> globalUiManager.showToast(effect.message)
            }
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.Black)
    ) {
        VideoPlayerSurface(
            videoUrl = uiState.videoUrl,
            isPlaying = uiState.isPlaying,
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

        if (!uiState.isAdPlaying) {
            CustomOttPlayerControls(
                uiState = uiState,
                onEvent = viewModel::onEvent,
                initialBrightness = gestureController.initialBrightness,
                initialVolume = gestureController.initialVolume,
                onBrightnessChange = gestureController.onBrightnessChange,
                onVolumeChange = gestureController.onVolumeChange,
                modifier = Modifier.fillMaxSize()
            )
        }
    }
}
