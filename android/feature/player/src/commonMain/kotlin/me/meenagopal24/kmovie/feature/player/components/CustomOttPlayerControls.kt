package me.meenagopal24.kmovie.feature.player.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.PlaylistPlay
import androidx.compose.material.icons.automirrored.filled.VolumeOff
import androidx.compose.material.icons.automirrored.filled.VolumeUp
import androidx.compose.material.icons.filled.AspectRatio
import androidx.compose.material.icons.filled.Audiotrack
import androidx.compose.material.icons.filled.Forward10
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.LockOpen
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Replay10
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Speed
import androidx.compose.material.icons.filled.Subtitles
import androidx.compose.material.icons.filled.WbSunny
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.PointerInputScope
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import me.meenagopal24.kmovie.core.designsystem.components.KMovieDropdownMenu
import me.meenagopal24.kmovie.feature.player.AspectRatioMode
import me.meenagopal24.kmovie.feature.player.PlayerSheet
import me.meenagopal24.kmovie.feature.player.PlayerUiEvent
import me.meenagopal24.kmovie.feature.player.PlayerUiState
import me.meenagopal24.kmovie.resources.Res
import me.meenagopal24.kmovie.resources.aspect_ratio_title
import me.meenagopal24.kmovie.resources.audio_track
import me.meenagopal24.kmovie.resources.back
import me.meenagopal24.kmovie.resources.default_audio
import me.meenagopal24.kmovie.resources.episodes
import me.meenagopal24.kmovie.resources.forward_15s
import me.meenagopal24.kmovie.resources.forward_15s_label
import me.meenagopal24.kmovie.resources.mute
import me.meenagopal24.kmovie.resources.play_or_pause
import me.meenagopal24.kmovie.resources.playback_speed
import me.meenagopal24.kmovie.resources.player_settings
import me.meenagopal24.kmovie.resources.quality_auto
import me.meenagopal24.kmovie.resources.quality_prefix
import me.meenagopal24.kmovie.resources.rewind_15s
import me.meenagopal24.kmovie.resources.rewind_15s_label
import me.meenagopal24.kmovie.resources.speed_format
import me.meenagopal24.kmovie.resources.speed_normal
import me.meenagopal24.kmovie.resources.subtitles
import me.meenagopal24.kmovie.resources.subtitles_off
import me.meenagopal24.kmovie.resources.unlock_controls
import me.meenagopal24.kmovie.resources.unmute
import org.jetbrains.compose.resources.stringResource
import kotlin.math.abs
import kotlin.time.Duration.Companion.milliseconds

@Composable
fun CustomOttPlayerControls(
    uiState: PlayerUiState,
    onEvent: (PlayerUiEvent) -> Unit,
    initialBrightness: Float = 0.5f,
    initialVolume: Float = 0.5f,
    onBrightnessChange: (Float) -> Unit = {},
    onVolumeChange: (Float) -> Unit = {},
    modifier: Modifier = Modifier
) {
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
                            true
                        }
                        Key.VolumeDown -> {
                            showBrightnessOverlay = false
                            doubleTapFeedback = null
                            volumeLevel = (volumeLevel - 0.05f).coerceIn(0.0f, 1.0f)
                            showVolumeOverlay = true
                            onVolumeChange(volumeLevel)
                            true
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
            Box(
                modifier = Modifier
                    .fillMaxHeight()
                    .fillMaxWidth(0.4f)
                    .align(if (feedback == DoubleTapFeedback.Rewind) Alignment.CenterStart else Alignment.CenterEnd)
                    .background(
                        MaterialTheme.colorScheme.scrim.copy(alpha = 0.45f),
                        shape = RoundedCornerShape(16.dp)
                    ),
                contentAlignment = Alignment.Center
            ) {
                AnimatedVisibility(
                    visible = true,
                    enter = fadeIn() + scaleIn(),
                    exit = fadeOut() + scaleOut()
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Icon(
                            imageVector = if (feedback == DoubleTapFeedback.Rewind) Icons.Default.Replay10 else Icons.Default.Forward10,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.onBackground,
                            modifier = Modifier.size(44.dp)
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = if (feedback == DoubleTapFeedback.Rewind) stringResource(Res.string.rewind_15s_label) else stringResource(Res.string.forward_15s_label),
                            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                            color = MaterialTheme.colorScheme.onBackground
                        )
                    }
                }
            }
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
                    hasEpisodes = uiState.hasEpisodes,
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

                    PlayerFloatingControlDock(
                        isPlaying = uiState.isPlaying,
                        isLocked = uiState.isLocked,
                        aspectRatioMode = uiState.aspectRatioMode,
                        onLockClick = { onEvent(PlayerUiEvent.ToggleLock) },
                        onRewind15Click = { onEvent(PlayerUiEvent.Rewind15s) },
                        onPlayPauseClick = { onEvent(PlayerUiEvent.TogglePlayPause) },
                        onForward15Click = { onEvent(PlayerUiEvent.Forward15s) },
                        onSelectAspectRatio = { mode -> onEvent(PlayerUiEvent.SelectAspectRatio(mode)) }
                    )
                }
            }
        }

        uiState.activeSheet?.let { sheet ->
            PlayerBottomSheet(
                sheet = sheet,
                uiState = uiState,
                onEvent = onEvent
            )
        }
    }
}

private suspend fun PointerInputScope.detectPlayerTouch(
    isLocked: Boolean,
    onTap: () -> Unit,
    onDoubleTap: (Offset) -> Unit,
    onVerticalDragStart: (Offset) -> Unit,
    onVerticalDrag: (dragAmount: Float) -> Unit,
    onDragEnd: () -> Unit
) {
    var lastTapTime = 0L
    var lastTapOffset = Offset.Zero

    awaitEachGesture {
        val down = awaitFirstDown(requireUnconsumed = false)
        val pointerId = down.id
        val downPosition = down.position
        var isDrag = false

        while (true) {
            val event = awaitPointerEvent()
            val change = event.changes.firstOrNull { it.id == pointerId } ?: break

            if (!change.pressed) {
                if (isDrag) {
                    onDragEnd()
                } else {
                    val now = change.uptimeMillis
                    val timeSinceLastTap = now - lastTapTime
                    val distanceSinceLastTap = (change.position - lastTapOffset).getDistance()

                    if (timeSinceLastTap < 350L && distanceSinceLastTap < 120f) {
                        lastTapTime = 0L
                        onDoubleTap(change.position)
                    } else {
                        lastTapTime = now
                        lastTapOffset = change.position
                        onTap()
                    }
                }
                break
            } else {
                val dragDistanceY = change.position.y - downPosition.y
                val dragDistanceX = change.position.x - downPosition.x
                val touchSlop = viewConfiguration.touchSlop

                if (!isDrag && !isLocked) {
                    if (abs(dragDistanceY) > touchSlop && abs(dragDistanceY) > abs(dragDistanceX)) {
                        isDrag = true
                        onVerticalDragStart(downPosition)
                    }
                }

                if (isDrag) {
                    change.consume()
                    val deltaY = change.position.y - change.previousPosition.y
                    onVerticalDrag(deltaY)
                }
            }
        }
    }
}

@Composable
private fun GestureLevelOverlay(
    value: Float,
    icon: ImageVector,
    modifier: Modifier = Modifier
) {
    Surface(
        modifier = modifier
            .width(56.dp)
            .height(160.dp),
        shape = RoundedCornerShape(28.dp),
        color = MaterialTheme.colorScheme.scrim.copy(alpha = 0.75f),
        border = BorderStroke(1.dp, Color.White.copy(alpha = 0.2f))
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(vertical = 14.dp, horizontal = 10.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.SpaceBetween
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.onBackground,
                modifier = Modifier.size(22.dp)
            )

            Box(
                modifier = Modifier
                    .width(6.dp)
                    .weight(1f)
                    .padding(vertical = 8.dp)
                    .clip(RoundedCornerShape(3.dp))
                    .background(Color.White.copy(alpha = 0.25f)),
                contentAlignment = Alignment.BottomCenter
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .fillMaxHeight(value.coerceIn(0f, 1f))
                        .clip(RoundedCornerShape(3.dp))
                        .background(MaterialTheme.colorScheme.primary)
                )
            }

            Text(
                text = "${(value * 100).toInt()}%",
                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                color = MaterialTheme.colorScheme.onBackground
            )
        }
    }
}

private enum class DoubleTapFeedback {
    Rewind, Forward
}

@Composable
private fun PlayerTopBar(
    title: String,
    hasEpisodes: Boolean,
    isMuted: Boolean,
    availableAudioTracks: List<String>,
    selectedAudioTrack: String,
    onSelectAudioTrack: (String) -> Unit,
    availableSubtitleTracks: List<String>,
    selectedSubtitleTrack: String,
    onSelectSubtitleTrack: (String) -> Unit,
    currentSpeed: Float,
    onSelectSpeed: (Float) -> Unit,
    availableQualities: List<String>,
    onSelectQuality: (String) -> Unit,
    onBackClick: () -> Unit,
    onEpisodesClick: () -> Unit,
    onMuteClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    var showAudioDropdown by remember { mutableStateOf(false) }
    var showSubtitlesDropdown by remember { mutableStateOf(false) }
    var showSpeedDropdown by remember { mutableStateOf(false) }
    var showSettingsDropdown by remember { mutableStateOf(false) }

    val defaultAudioText = stringResource(Res.string.default_audio)
    val subtitlesOffText = stringResource(Res.string.subtitles_off)
    val qualityAutoText = stringResource(Res.string.quality_auto)
    val speedNormalText = stringResource(Res.string.speed_normal)

    Row(
        modifier = modifier
            .fillMaxWidth()
            .statusBarsPadding()
            .padding(horizontal = 16.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        IconButton(onClick = onBackClick) {
            Icon(
                imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                contentDescription = stringResource(Res.string.back),
                tint = MaterialTheme.colorScheme.onBackground,
                modifier = Modifier.size(24.dp)
            )
        }

        if (hasEpisodes) {
            TextButton(
                onClick = onEpisodesClick,
                colors = ButtonDefaults.textButtonColors(contentColor = MaterialTheme.colorScheme.onBackground)
            ) {
                Icon(
                    imageVector = Icons.AutoMirrored.Filled.PlaylistPlay,
                    contentDescription = stringResource(Res.string.episodes),
                    tint = MaterialTheme.colorScheme.onBackground,
                    modifier = Modifier.size(22.dp)
                )
                Spacer(modifier = Modifier.width(4.dp))
                Text(
                    text = stringResource(Res.string.episodes),
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                    color = MaterialTheme.colorScheme.onBackground
                )
            }
        }

        Spacer(modifier = Modifier.width(8.dp))

        Text(
            text = title,
            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.SemiBold),
            color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.9f),
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.weight(1f)
        )

        Spacer(modifier = Modifier.width(8.dp))

        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            Box {
                IconButton(onClick = { showAudioDropdown = true }) {
                    Icon(
                        imageVector = Icons.Default.Audiotrack,
                        contentDescription = stringResource(Res.string.audio_track),
                        tint = MaterialTheme.colorScheme.onBackground,
                        modifier = Modifier.size(22.dp)
                    )
                }
                KMovieDropdownMenu(
                    expanded = showAudioDropdown,
                    onDismissRequest = { showAudioDropdown = false },
                    items = availableAudioTracks.ifEmpty { listOf(defaultAudioText) },
                    selectedItem = selectedAudioTrack,
                    itemLabel = { it },
                    onItemSelected = onSelectAudioTrack
                )
            }

            Box {
                IconButton(onClick = { showSubtitlesDropdown = true }) {
                    Icon(
                        imageVector = Icons.Default.Subtitles,
                        contentDescription = stringResource(Res.string.subtitles),
                        tint = MaterialTheme.colorScheme.onBackground,
                        modifier = Modifier.size(22.dp)
                    )
                }
                KMovieDropdownMenu(
                    expanded = showSubtitlesDropdown,
                    onDismissRequest = { showSubtitlesDropdown = false },
                    items = availableSubtitleTracks.ifEmpty { listOf(subtitlesOffText) },
                    selectedItem = selectedSubtitleTrack,
                    itemLabel = { it },
                    onItemSelected = onSelectSubtitleTrack
                )
            }

            Box {
                IconButton(onClick = { showSpeedDropdown = true }) {
                    Icon(
                        imageVector = Icons.Default.Speed,
                        contentDescription = stringResource(Res.string.playback_speed),
                        tint = MaterialTheme.colorScheme.onBackground,
                        modifier = Modifier.size(22.dp)
                    )
                }
                val speedOptions = listOf(0.5f, 0.75f, 1.0f, 1.25f, 1.5f, 2.0f)
                KMovieDropdownMenu(
                    expanded = showSpeedDropdown,
                    onDismissRequest = { showSpeedDropdown = false },
                    items = speedOptions,
                    selectedItem = currentSpeed,
                    itemLabel = { if (it == 1.0f) speedNormalText else stringResource(Res.string.speed_format, it.toString()) },
                    onItemSelected = onSelectSpeed
                )
            }

            Box {
                IconButton(onClick = { showSettingsDropdown = true }) {
                    Icon(
                        imageVector = Icons.Default.Settings,
                        contentDescription = stringResource(Res.string.player_settings),
                        tint = MaterialTheme.colorScheme.onBackground,
                        modifier = Modifier.size(22.dp)
                    )
                }
                val qualityOptions = availableQualities.ifEmpty { listOf(qualityAutoText) }
                KMovieDropdownMenu(
                    expanded = showSettingsDropdown,
                    onDismissRequest = { showSettingsDropdown = false },
                    items = qualityOptions,
                    selectedItem = qualityOptions.firstOrNull(),
                    itemLabel = { stringResource(Res.string.quality_prefix, it) },
                    onItemSelected = onSelectQuality
                )
            }

            IconButton(onClick = onMuteClick) {
                Icon(
                    imageVector = if (isMuted) Icons.AutoMirrored.Filled.VolumeOff else Icons.AutoMirrored.Filled.VolumeUp,
                    contentDescription = if (isMuted) stringResource(Res.string.unmute) else stringResource(Res.string.mute),
                    tint = MaterialTheme.colorScheme.onBackground,
                    modifier = Modifier.size(22.dp)
                )
            }
        }
    }
}

@Composable
private fun PlayerTimelineBar(
    currentPosMs: Long,
    totalDurationMs: Long,
    currentTimeFormatted: String,
    totalTimeFormatted: String,
    onSeek: (Long) -> Unit,
    modifier: Modifier = Modifier
) {
    var isScrubbing by remember { mutableStateOf(false) }
    var scrubPosMs by remember { mutableStateOf(0f) }

    val activeValue = if (isScrubbing) scrubPosMs else currentPosMs.toFloat()
    val totalRange = totalDurationMs.toFloat().coerceAtLeast(1f)
    val progressFraction = (activeValue / totalRange).coerceIn(0f, 1f)

    val primaryColor = MaterialTheme.colorScheme.primary
    val trackInactiveColor = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.25f)

    Column(modifier = modifier.fillMaxWidth()) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(24.dp)
                .pointerInput(totalRange) {
                    detectTapGestures { offset ->
                        val newFraction = (offset.x / size.width).coerceIn(0f, 1f)
                        val seekTarget = (newFraction * totalRange).toLong()
                        onSeek(seekTarget)
                    }
                }
                .pointerInput(totalRange) {
                    detectHorizontalDragGestures(
                        onDragStart = { offset ->
                            isScrubbing = true
                            val newFraction = (offset.x / size.width).coerceIn(0f, 1f)
                            scrubPosMs = newFraction * totalRange
                        },
                        onDragEnd = {
                            onSeek(scrubPosMs.toLong())
                            isScrubbing = false
                        },
                        onDragCancel = {
                            isScrubbing = false
                        },
                        onHorizontalDrag = { change, dragAmount ->
                            change.consume()
                            val width = size.width.toFloat()
                            if (width > 0) {
                                val deltaFraction = dragAmount / width
                                val currentFrac = (scrubPosMs / totalRange).coerceIn(0f, 1f)
                                val updatedFrac = (currentFrac + deltaFraction).coerceIn(0f, 1f)
                                scrubPosMs = updatedFrac * totalRange
                            }
                        }
                    )
                },
            contentAlignment = Alignment.Center
        ) {
            Canvas(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(if (isScrubbing) 5.dp else 3.dp)
                    .clip(RoundedCornerShape(2.dp))
            ) {
                val canvasWidth = size.width
                val canvasHeight = size.height
                val cornerRadius = CornerRadius(canvasHeight / 2, canvasHeight / 2)

                drawRoundRect(
                    color = trackInactiveColor,
                    size = Size(canvasWidth, canvasHeight),
                    cornerRadius = cornerRadius
                )

                val activeWidth = canvasWidth * progressFraction
                if (activeWidth > 0f) {
                    drawRoundRect(
                        brush = Brush.horizontalGradient(
                            colors = listOf(
                                primaryColor,
                                Color(0xFFFFD700)
                            ),
                            startX = 0f,
                            endX = canvasWidth
                        ),
                        size = Size(activeWidth, canvasHeight),
                        cornerRadius = cornerRadius
                    )
                }

                if (isScrubbing) {
                    drawCircle(
                        color = Color.White,
                        radius = canvasHeight * 1.5f,
                        center = Offset(activeWidth, canvasHeight / 2)
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(2.dp))

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 2.dp),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = if (isScrubbing) formatMsToTime(scrubPosMs.toLong()) else currentTimeFormatted,
                style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.SemiBold),
                color = if (isScrubbing) primaryColor else MaterialTheme.colorScheme.onBackground.copy(alpha = 0.9f)
            )

            Text(
                text = totalTimeFormatted,
                style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.SemiBold),
                color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.7f)
            )
        }
    }
}

private fun formatMsToTime(ms: Long): String {
    val totalSeconds = (ms / 1000).coerceAtLeast(0)
    val minutes = totalSeconds / 60
    val seconds = totalSeconds % 60
    val hours = minutes / 60
    return if (hours > 0) {
        val remMinutes = minutes % 60
        "${hours.toString().padStart(2, '0')}:${remMinutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}"
    } else {
        "${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}"
    }
}

@Composable
private fun PlayerFloatingControlDock(
    isPlaying: Boolean,
    isLocked: Boolean,
    aspectRatioMode: AspectRatioMode,
    onLockClick: () -> Unit,
    onRewind15Click: () -> Unit,
    onPlayPauseClick: () -> Unit,
    onForward15Click: () -> Unit,
    onSelectAspectRatio: (AspectRatioMode) -> Unit,
    modifier: Modifier = Modifier
) {
    var showAspectRatioDropdown by remember { mutableStateOf(false) }
    val primaryColor = MaterialTheme.colorScheme.primary
    val aspectRatioTitle = stringResource(Res.string.aspect_ratio_title)

    Box(
        modifier = modifier
            .clip(RoundedCornerShape(32.dp))
            .background(MaterialTheme.colorScheme.scrim.copy(alpha = 0.65f))
            .border(1.dp, MaterialTheme.colorScheme.onBackground.copy(alpha = 0.2f), RoundedCornerShape(32.dp))
            .padding(horizontal = 20.dp, vertical = 6.dp)
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(20.dp)
        ) {
            IconButton(onClick = onLockClick) {
                Icon(
                    imageVector = if (isLocked) Icons.Default.Lock else Icons.Default.LockOpen,
                    contentDescription = stringResource(Res.string.unlock_controls),
                    tint = MaterialTheme.colorScheme.onBackground,
                    modifier = Modifier.size(22.dp)
                )
            }

            IconButton(onClick = onRewind15Click) {
                Icon(
                    imageVector = Icons.Default.Replay10,
                    contentDescription = stringResource(Res.string.rewind_15s),
                    tint = MaterialTheme.colorScheme.onBackground,
                    modifier = Modifier.size(28.dp)
                )
            }

            IconButton(
                onClick = onPlayPauseClick,
                modifier = Modifier
                    .size(48.dp)
                    .clip(CircleShape)
                    .background(primaryColor)
            ) {
                Icon(
                    imageVector = if (isPlaying) Icons.Default.Pause else Icons.Default.PlayArrow,
                    contentDescription = stringResource(Res.string.play_or_pause),
                    tint = MaterialTheme.colorScheme.onPrimary,
                    modifier = Modifier.size(28.dp)
                )
            }

            IconButton(onClick = onForward15Click) {
                Icon(
                    imageVector = Icons.Default.Forward10,
                    contentDescription = stringResource(Res.string.forward_15s),
                    tint = MaterialTheme.colorScheme.onBackground,
                    modifier = Modifier.size(28.dp)
                )
            }

            Box {
                IconButton(onClick = { showAspectRatioDropdown = true }) {
                    Icon(
                        imageVector = Icons.Default.AspectRatio,
                        contentDescription = aspectRatioTitle,
                        tint = MaterialTheme.colorScheme.onBackground,
                        modifier = Modifier.size(22.dp)
                    )
                }

                KMovieDropdownMenu(
                    expanded = showAspectRatioDropdown,
                    onDismissRequest = { showAspectRatioDropdown = false },
                    items = AspectRatioMode.entries,
                    selectedItem = aspectRatioMode,
                    itemLabel = { it.label },
                    onItemSelected = onSelectAspectRatio
                )
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun PlayerBottomSheet(
    sheet: PlayerSheet,
    uiState: PlayerUiState,
    onEvent: (PlayerUiEvent) -> Unit
) {
    ModalBottomSheet(
        onDismissRequest = { onEvent(PlayerUiEvent.CloseSheet) },
        containerColor = MaterialTheme.colorScheme.surface
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(20.dp)
        ) {
            when (sheet) {
                PlayerSheet.EPISODES -> {
                    Text(
                        text = stringResource(Res.string.episodes),
                        style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold),
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(uiState.episodes, key = { it.id }) { episode ->
                            val isSelected = episode.id == uiState.activeEpisodeId
                            Card(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { onEvent(PlayerUiEvent.SelectEpisode(episode.id)) },
                                colors = CardDefaults.cardColors(
                                    containerColor = if (isSelected) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceVariant
                                )
                            ) {
                                Row(
                                    modifier = Modifier.padding(14.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = "E${episode.number}",
                                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                    Spacer(modifier = Modifier.width(14.dp))
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = episode.title,
                                            style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.SemiBold),
                                            color = MaterialTheme.colorScheme.onSurface
                                        )
                                        if (episode.duration.isNotEmpty()) {
                                            Text(
                                                text = episode.duration,
                                                style = MaterialTheme.typography.labelMedium,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
                else -> {}
            }
        }
    }
}
