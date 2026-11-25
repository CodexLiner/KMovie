package me.meenagopal24.kmovie.feature.player.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.VolumeOff
import androidx.compose.material.icons.automirrored.filled.VolumeUp
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.WbSunny
import androidx.compose.material.icons.outlined.VideoLibrary
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import me.meenagopal24.kmovie.feature.player.PlayerSheet
import me.meenagopal24.kmovie.feature.player.PlayerUiEvent
import me.meenagopal24.kmovie.feature.player.PlayerUiState
import me.meenagopal24.kmovie.resources.Res
import me.meenagopal24.kmovie.resources.back
import me.meenagopal24.kmovie.resources.episodes
import me.meenagopal24.kmovie.resources.forward_15s_label
import me.meenagopal24.kmovie.resources.oops
import me.meenagopal24.kmovie.resources.retry
import me.meenagopal24.kmovie.resources.rewind_15s_label
import me.meenagopal24.kmovie.resources.suggestions_label
import me.meenagopal24.kmovie.resources.unlock_controls
import org.jetbrains.compose.resources.stringResource
import kotlin.time.Duration.Companion.milliseconds

@Composable
fun CustomOttPlayerControls(
    uiState: PlayerUiState,
    onEvent: (PlayerUiEvent) -> Unit,
    modifier: Modifier = Modifier,
    initialBrightness: Float = 0.5f,
    initialVolume: Float = 0.5f,
    onBrightnessChange: (Float) -> Unit = {},
    onVolumeChange: (Float) -> Unit = {}
) {
    if (uiState.errorMessage != null || uiState.isAuthRequired || (!uiState.isLoading && uiState.videoUrl.isBlank())) {
        PlayerErrorContent(
            errorMessage = uiState.errorMessage ?: "Video stream URL is unavailable.",
            isAuthRequired = uiState.isAuthRequired,
            onRetry = { onEvent(PlayerUiEvent.Retry) },
            onSignIn = { onEvent(PlayerUiEvent.OnSignInClick) },
            onBackClick = { onEvent(PlayerUiEvent.OnBackClick) },
            modifier = modifier
        )
        return
    }

    var doubleTapFeedback by remember { mutableStateOf<DoubleTapFeedback?>(null) }

    var brightnessLevel by remember(initialBrightness) { mutableStateOf(initialBrightness) }
    var volumeLevel by remember(initialVolume) { mutableStateOf(initialVolume) }

    var showBrightnessOverlay by remember { mutableStateOf(false) }
    var showVolumeOverlay by remember { mutableStateOf(false) }
    var isDraggingVertical by remember { mutableStateOf(false) }
    var isLeftDragArea by remember { mutableStateOf(false) }

    val focusRequester = remember { FocusRequester() }
    val isAnyOverlayActive = showBrightnessOverlay || showVolumeOverlay || doubleTapFeedback != null

    LaunchedEffect(Unit) {
        focusRequester.requestFocus()
    }

    LaunchedEffect(doubleTapFeedback) {
        if (doubleTapFeedback != null) {
            delay(750.milliseconds)
            doubleTapFeedback = null
        }
    }

    LaunchedEffect(brightnessLevel, isDraggingVertical) {
        if (showBrightnessOverlay && !isDraggingVertical) {
            delay(1000.milliseconds)
            showBrightnessOverlay = false
        }
    }

    LaunchedEffect(volumeLevel, isDraggingVertical) {
        if (showVolumeOverlay && !isDraggingVertical) {
            delay(1000.milliseconds)
            showVolumeOverlay = false
        }
    }

    Box(
        modifier = modifier
            .fillMaxSize()
            .focusRequester(focusRequester)
            .focusable()
            .onPreviewKeyEvent { keyEvent ->
                if (keyEvent.type == KeyEventType.KeyDown) {
                    when (keyEvent.key) {
                        Key.VolumeUp -> {
                            showBrightnessOverlay = false
                            doubleTapFeedback = null
                            volumeLevel = (volumeLevel + 0.05f).coerceIn(0.0f, 1.0f)
                            showVolumeOverlay = true
                            onVolumeChange(volumeLevel)
                            false
                        }
                        Key.VolumeDown -> {
                            showBrightnessOverlay = false
                            doubleTapFeedback = null
                            volumeLevel = (volumeLevel - 0.05f).coerceIn(0.0f, 1.0f)
                            showVolumeOverlay = true
                            onVolumeChange(volumeLevel)
                            false
                        }
                        else -> false
                    }
                } else false
            }
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .pointerInput(uiState.isLocked) {
                    detectPlayerTouch(
                        isLocked = uiState.isLocked,
                        onTap = {
                            if (!isAnyOverlayActive) {
                                onEvent(PlayerUiEvent.ToggleControls)
                            }
                        },
                        onDoubleTap = { offset ->
                            if (!uiState.isLocked) {
                                showBrightnessOverlay = false
                                showVolumeOverlay = false
                                val isLeft = offset.x < (size.width / 2)
                                if (isLeft) {
                                    onEvent(PlayerUiEvent.Rewind15s)
                                    doubleTapFeedback = DoubleTapFeedback.Rewind
                                } else {
                                    onEvent(PlayerUiEvent.Forward15s)
                                    doubleTapFeedback = DoubleTapFeedback.Forward
                                }
                            }
                        },
                        onVerticalDragStart = { offset ->
                            isDraggingVertical = true
                            isLeftDragArea = offset.x < (size.width / 2)
                            doubleTapFeedback = null
                            if (isLeftDragArea) {
                                showVolumeOverlay = false
                            } else {
                                showBrightnessOverlay = false
                            }
                        },
                        onVerticalDrag = { deltaAmount ->
                            val height = size.height.toFloat()
                            if (height > 0) {
                                val delta = -deltaAmount / height
                                if (isLeftDragArea) {
                                    brightnessLevel = (brightnessLevel + delta).coerceIn(0.01f, 1.0f)
                                    showBrightnessOverlay = true
                                    onBrightnessChange(brightnessLevel)
                                } else {
                                    volumeLevel = (volumeLevel + delta).coerceIn(0.0f, 1.0f)
                                    showVolumeOverlay = true
                                    onVolumeChange(volumeLevel)
                                }
                            }
                        },
                        onDragEnd = {
                            isDraggingVertical = false
                        }
                    )
                }
        )

        AnimatedVisibility(
            visible = showBrightnessOverlay,
            enter = fadeIn() + scaleIn(),
            exit = fadeOut() + scaleOut(),
            modifier = Modifier
                .align(Alignment.CenterStart)
                .padding(start = 32.dp)
        ) {
            GestureLevelOverlay(
                value = brightnessLevel,
                icon = Icons.Default.WbSunny
            )
        }

        AnimatedVisibility(
            visible = showVolumeOverlay,
            enter = fadeIn() + scaleIn(),
            exit = fadeOut() + scaleOut(),
            modifier = Modifier
                .align(Alignment.CenterEnd)
                .padding(end = 32.dp)
        ) {
            GestureLevelOverlay(
                value = volumeLevel,
                icon = if (volumeLevel <= 0f) Icons.AutoMirrored.Filled.VolumeOff else Icons.AutoMirrored.Filled.VolumeUp
            )
        }

        doubleTapFeedback?.let { feedback ->
            DoubleTapFeedbackOverlay(
                feedback = feedback,
                rewindText = stringResource(Res.string.rewind_15s_label),
                forwardText = stringResource(Res.string.forward_15s_label),
                modifier = Modifier.align(if (feedback == DoubleTapFeedback.Rewind) Alignment.CenterStart else Alignment.CenterEnd)
            )
        }

        if (uiState.isLoading || uiState.isBuffering) {
            Box(
                modifier = Modifier.fillMaxSize(),
                contentAlignment = Alignment.Center
            ) {
                CircularProgressIndicator(
                    color = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(56.dp)
                )
            }
        }

        if (uiState.isLocked) {
            AnimatedVisibility(
                visible = uiState.showControls && !isAnyOverlayActive,
                enter = fadeIn(),
                exit = fadeOut(),
                modifier = Modifier
                    .align(Alignment.BottomStart)
                    .padding(24.dp)
            ) {
                IconButton(
                    onClick = { onEvent(PlayerUiEvent.ToggleLock) },
                    modifier = Modifier
                        .size(48.dp)
                        .clip(CircleShape)
                        .background(MaterialTheme.colorScheme.scrim.copy(alpha = 0.75f))
                        .border(1.dp, MaterialTheme.colorScheme.onBackground.copy(alpha = 0.4f), CircleShape)
                ) {
                    Icon(
                        imageVector = Icons.Default.Lock,
                        contentDescription = stringResource(Res.string.unlock_controls),
                        tint = MaterialTheme.colorScheme.onBackground
                    )
                }
            }
            return@Box
        }

        AnimatedVisibility(
            visible = uiState.showControls && !isAnyOverlayActive,
            enter = fadeIn(),
            exit = fadeOut(),
            modifier = Modifier.fillMaxSize()
        ) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(
                        Brush.verticalGradient(
                            colors = listOf(
                                MaterialTheme.colorScheme.scrim.copy(alpha = 0.85f),
                                MaterialTheme.colorScheme.scrim.copy(alpha = 0.25f),
                                MaterialTheme.colorScheme.scrim.copy(alpha = 0.0f),
                                MaterialTheme.colorScheme.scrim.copy(alpha = 0.25f),
                                MaterialTheme.colorScheme.scrim.copy(alpha = 0.85f)
                            )
                        )
                    )
            ) {
                PlayerTopBar(
                    title = uiState.displayTitle,
                    hasEpisodes = uiState.hasEpisodes || uiState.hasSuggestions,
                    episodesLabel = if (uiState.hasEpisodes) {
                        stringResource(Res.string.episodes)
                    } else {
                        stringResource(Res.string.suggestions_label)
                    },
                    isMuted = uiState.isMuted,
                    availableAudioTracks = uiState.availableAudioTracks,
                    selectedAudioTrack = uiState.selectedAudioTrack,
                    onSelectAudioTrack = { track -> onEvent(PlayerUiEvent.SelectAudioTrack(track)) },
                    availableSubtitleTracks = uiState.availableSubtitleTracks,
                    selectedSubtitleTrack = uiState.selectedSubtitleTrack,
                    onSelectSubtitleTrack = { track -> onEvent(PlayerUiEvent.SelectSubtitleTrack(track)) },
                    currentSpeed = uiState.playbackSpeed,
                    onSelectSpeed = { speed -> onEvent(PlayerUiEvent.SetPlaybackSpeed(speed)) },
                    availableQualities = uiState.availableQualities,
                    onSelectQuality = { },
                    onBackClick = { onEvent(PlayerUiEvent.OnBackClick) },
                    onEpisodesClick = { onEvent(PlayerUiEvent.OpenSheet(PlayerSheet.EPISODES)) },
                    onMuteClick = { onEvent(PlayerUiEvent.ToggleMute) },
                    modifier = Modifier.align(Alignment.TopCenter)
                )

                Column(
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .fillMaxWidth()
                        .padding(horizontal = 24.dp, vertical = 16.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    PlayerTimelineBar(
                        currentPosMs = uiState.currentPositionMs,
                        totalDurationMs = uiState.totalDurationMs,
                        currentTimeFormatted = uiState.formattedCurrentTime,
                        totalTimeFormatted = uiState.formattedTotalTime,
                        onSeek = { position -> onEvent(PlayerUiEvent.SeekTo(position)) }
                    )

                    Spacer(modifier = Modifier.height(12.dp))

                    Box(modifier = Modifier.fillMaxWidth()) {
                        PlayerFloatingControlDock(
                            isPlaying = uiState.isPlaying,
                            isLocked = uiState.isLocked,
                            aspectRatioMode = uiState.aspectRatioMode,
                            onLockClick = { onEvent(PlayerUiEvent.ToggleLock) },
                            onRewind15Click = { onEvent(PlayerUiEvent.Rewind15s) },
                            onPlayPauseClick = { onEvent(PlayerUiEvent.TogglePlayPause) },
                            onForward15Click = { onEvent(PlayerUiEvent.Forward15s) },
                            onSelectAspectRatio = { mode -> onEvent(PlayerUiEvent.SelectAspectRatio(mode)) },
                            modifier = Modifier.align(Alignment.Center)
                        )

                        if (uiState.hasEpisodes || uiState.hasSuggestions) {
                            val drawerLabel = if (uiState.hasEpisodes) {
                                stringResource(Res.string.episodes)
                            } else {
                                stringResource(Res.string.suggestions_label)
                            }
                            OutlinedButton(
                                onClick = { onEvent(PlayerUiEvent.OpenSheet(PlayerSheet.EPISODES)) },
                                shape = RoundedCornerShape(24.dp),
                                border = BorderStroke(1.dp, Color.White.copy(alpha = 0.25f)),
                                colors = ButtonDefaults.outlinedButtonColors(
                                    containerColor = MaterialTheme.colorScheme.scrim.copy(alpha = 0.65f),
                                    contentColor = Color.White
                                ),
                                modifier = Modifier.align(Alignment.CenterEnd)
                            ) {
                                Icon(
                                    imageVector = Icons.Outlined.VideoLibrary,
                                    contentDescription = drawerLabel,
                                    modifier = Modifier.size(18.dp)
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(
                                    text = drawerLabel,
                                    style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold)
                                )
                            }
                        }
                    }
                }
            }
        }

        if (uiState.isPlaybackEnded) {
            PlayerUpNextOverlay(
                uiState = uiState,
                onEvent = onEvent,
                modifier = Modifier.fillMaxSize()
            )
        }

        uiState.activeSheet?.let { sheet ->
            if (sheet == PlayerSheet.EPISODES) {
                PlayerEpisodesOverlay(
                    uiState = uiState,
                    onEvent = onEvent,
                    modifier = Modifier.fillMaxSize()
                )
            } else {
                PlayerBottomSheet(
                    sheet = sheet,
                    uiState = uiState,
                    onEvent = onEvent
                )
            }
        }
    }
}

@Composable
private fun PlayerErrorContent(
    errorMessage: String,
    isAuthRequired: Boolean,
    onRetry: () -> Unit,
    onSignIn: () -> Unit,
    onBackClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Box(
        modifier = modifier
            .fillMaxSize()
            .background(Color.Black.copy(alpha = 0.95f))
    ) {
        IconButton(
            onClick = onBackClick,
            modifier = Modifier
                .align(Alignment.TopStart)
                .statusBarsPadding()
                .padding(16.dp)
        ) {
            Icon(
                imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                contentDescription = stringResource(Res.string.back),
                tint = MaterialTheme.colorScheme.onBackground,
                modifier = Modifier.size(28.dp)
            )
        }

        Column(
            modifier = Modifier
                .align(Alignment.Center)
                .padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            Text(
                text = if (isAuthRequired) "Sign In Required" else stringResource(Res.string.oops),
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

            if (isAuthRequired) {
                Button(
                    onClick = onSignIn,
                    shape = RoundedCornerShape(24.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = MaterialTheme.colorScheme.primary,
                        contentColor = MaterialTheme.colorScheme.onPrimary
                    )
                ) {
                    Text(
                        text = "Sign In to Watch",
                        style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp)
                    )
                }
            } else {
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
    }
}
