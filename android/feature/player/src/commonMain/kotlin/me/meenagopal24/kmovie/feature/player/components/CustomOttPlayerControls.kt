package me.meenagopal24.kmovie.feature.player.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.RadioButton
import androidx.compose.material3.RadioButtonDefaults
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import me.meenagopal24.kmovie.feature.player.AspectRatioMode
import me.meenagopal24.kmovie.feature.player.PlayerSheet
import me.meenagopal24.kmovie.feature.player.PlayerUiEvent
import me.meenagopal24.kmovie.feature.player.PlayerUiState
import me.meenagopal24.kmovie.resources.Res
import me.meenagopal24.kmovie.resources.audio_and_subtitles
import me.meenagopal24.kmovie.resources.audio_language
import me.meenagopal24.kmovie.resources.audio_track
import me.meenagopal24.kmovie.resources.back
import me.meenagopal24.kmovie.resources.done
import me.meenagopal24.kmovie.resources.episodes
import me.meenagopal24.kmovie.resources.forward_15s
import me.meenagopal24.kmovie.resources.forward_15s_label
import me.meenagopal24.kmovie.resources.mute
import me.meenagopal24.kmovie.resources.play_or_pause
import me.meenagopal24.kmovie.resources.playback_speed
import me.meenagopal24.kmovie.resources.player_settings
import me.meenagopal24.kmovie.resources.rewind_15s
import me.meenagopal24.kmovie.resources.rewind_15s_label
import me.meenagopal24.kmovie.resources.speed_format
import me.meenagopal24.kmovie.resources.speed_normal
import me.meenagopal24.kmovie.resources.streaming_quality
import me.meenagopal24.kmovie.resources.subtitles
import me.meenagopal24.kmovie.resources.unlock_controls
import me.meenagopal24.kmovie.resources.unmute
import org.jetbrains.compose.resources.stringResource
import kotlin.time.Duration.Companion.milliseconds

@Composable
fun CustomOttPlayerControls(
    uiState: PlayerUiState,
    onEvent: (PlayerUiEvent) -> Unit,
    modifier: Modifier = Modifier
) {
    var doubleTapFeedback by remember { mutableStateOf<DoubleTapFeedback?>(null) }

    LaunchedEffect(doubleTapFeedback) {
        if (doubleTapFeedback != null) {
            delay(750.milliseconds)
            doubleTapFeedback = null
        }
    }

    Box(
        modifier = modifier
            .fillMaxSize()
            .pointerInput(uiState.isLocked) {
                detectTapGestures(
                    onTap = {
                        onEvent(PlayerUiEvent.ToggleControls)
                    },
                    onDoubleTap = { offset ->
                        if (!uiState.isLocked) {
                            val isLeft = offset.x < (size.width / 2)
                            if (isLeft) {
                                onEvent(PlayerUiEvent.Rewind15s)
                                doubleTapFeedback = DoubleTapFeedback.Rewind
                            } else {
                                onEvent(PlayerUiEvent.Forward15s)
                                doubleTapFeedback = DoubleTapFeedback.Forward
                            }
                        }
                    }
                )
            }
    ) {
        // Double-Tap Animated Ripple Feedback Overlay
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

        // Lock Screen Unlock Button
        if (uiState.isLocked) {
            AnimatedVisibility(
                visible = uiState.showControls,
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
            return
        }

        // Full Controls Overlay
        AnimatedVisibility(
            visible = uiState.showControls,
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
                // Top Bar
                PlayerTopBar(
                    title = uiState.displayTitle,
                    hasEpisodes = uiState.hasEpisodes,
                    isMuted = uiState.isMuted,
                    onBackClick = { onEvent(PlayerUiEvent.OnBackClick) },
                    onEpisodesClick = { onEvent(PlayerUiEvent.OpenSheet(PlayerSheet.EPISODES)) },
                    onMuteClick = { onEvent(PlayerUiEvent.ToggleMute) },
                    modifier = Modifier.align(Alignment.TopCenter)
                )

                // Right Quick Action Column
                PlayerRightActionColumn(
                    onAudioSubClick = { onEvent(PlayerUiEvent.OpenSheet(PlayerSheet.AUDIO_SUBTITLES)) },
                    onSpeedClick = { onEvent(PlayerUiEvent.OpenSheet(PlayerSheet.SPEED)) },
                    onSettingsClick = { onEvent(PlayerUiEvent.OpenSheet(PlayerSheet.SETTINGS)) },
                    modifier = Modifier
                        .align(Alignment.CenterEnd)
                        .padding(end = 16.dp)
                )

                // Bottom Overlay Area (Progress bar + Floating Center Controls)
                Column(
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .fillMaxWidth()
                        .padding(horizontal = 24.dp, vertical = 16.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    // Smooth Timeline Slider & Timestamps
                    PlayerTimelineBar(
                        currentPosMs = uiState.currentPositionMs,
                        totalDurationMs = uiState.totalDurationMs,
                        currentTimeFormatted = uiState.formattedCurrentTime,
                        totalTimeFormatted = uiState.formattedTotalTime,
                        onSeek = { position -> onEvent(PlayerUiEvent.SeekTo(position)) }
                    )

                    Spacer(modifier = Modifier.height(12.dp))

                    // Floating Glassmorphic Center Dock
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

        // Bottom Sheets for OTT Features
        uiState.activeSheet?.let { sheet ->
            PlayerBottomSheet(
                sheet = sheet,
                uiState = uiState,
                onEvent = onEvent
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
    onBackClick: () -> Unit,
    onEpisodesClick: () -> Unit,
    onMuteClick: () -> Unit,
    modifier: Modifier = Modifier
) {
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

        Spacer(modifier = Modifier.weight(1f))

        Text(
            text = title,
            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.SemiBold),
            color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.9f),
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )

        Spacer(modifier = Modifier.weight(1f))

        IconButton(onClick = onMuteClick) {
            Icon(
                imageVector = if (isMuted) Icons.AutoMirrored.Filled.VolumeOff else Icons.AutoMirrored.Filled.VolumeUp,
                contentDescription = if (isMuted) stringResource(Res.string.unmute) else stringResource(Res.string.mute),
                tint = MaterialTheme.colorScheme.onBackground,
                modifier = Modifier.size(24.dp)
            )
        }
    }
}

@Composable
private fun PlayerRightActionColumn(
    onAudioSubClick: () -> Unit,
    onSpeedClick: () -> Unit,
    onSettingsClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier,
        verticalArrangement = Arrangement.spacedBy(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        IconButton(onClick = onAudioSubClick) {
            Icon(
                imageVector = Icons.Default.Audiotrack,
                contentDescription = stringResource(Res.string.audio_track),
                tint = MaterialTheme.colorScheme.onBackground,
                modifier = Modifier.size(24.dp)
            )
        }

        IconButton(onClick = onAudioSubClick) {
            Icon(
                imageVector = Icons.Default.Subtitles,
                contentDescription = stringResource(Res.string.subtitles),
                tint = MaterialTheme.colorScheme.onBackground,
                modifier = Modifier.size(24.dp)
            )
        }

        IconButton(onClick = onSpeedClick) {
            Icon(
                imageVector = Icons.Default.Speed,
                contentDescription = stringResource(Res.string.playback_speed),
                tint = MaterialTheme.colorScheme.onBackground,
                modifier = Modifier.size(24.dp)
            )
        }

        IconButton(onClick = onSettingsClick) {
            Icon(
                imageVector = Icons.Default.Settings,
                contentDescription = stringResource(Res.string.player_settings),
                tint = MaterialTheme.colorScheme.onBackground,
                modifier = Modifier.size(24.dp)
            )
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
    val primaryColor = MaterialTheme.colorScheme.primary

    Column(modifier = modifier.fillMaxWidth()) {
        Slider(
            value = activeValue,
            onValueChange = { value ->
                isScrubbing = true
                scrubPosMs = value
            },
            onValueChangeFinished = {
                onSeek(scrubPosMs.toLong())
                isScrubbing = false
            },
            valueRange = 0f..totalDurationMs.toFloat().coerceAtLeast(1f),
            colors = SliderDefaults.colors(
                thumbColor = primaryColor,
                activeTrackColor = primaryColor,
                inactiveTrackColor = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.3f)
            ),
            modifier = Modifier.fillMaxWidth()
        )

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 4.dp),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = currentTimeFormatted,
                style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
                color = MaterialTheme.colorScheme.onBackground
            )

            Text(
                text = totalTimeFormatted,
                style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
                color = MaterialTheme.colorScheme.onBackground
            )
        }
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

            // Single Icon-Based Aspect Ratio Button with Dropdown Menu
            Box {
                IconButton(onClick = { showAspectRatioDropdown = true }) {
                    Icon(
                        imageVector = Icons.Default.AspectRatio,
                        contentDescription = "Aspect Ratio",
                        tint = MaterialTheme.colorScheme.onBackground,
                        modifier = Modifier.size(22.dp)
                    )
                }

                DropdownMenu(
                    expanded = showAspectRatioDropdown,
                    onDismissRequest = { showAspectRatioDropdown = false },
                    modifier = Modifier.background(MaterialTheme.colorScheme.surface)
                ) {
                    AspectRatioMode.entries.forEach { mode ->
                        DropdownMenuItem(
                            text = {
                                Text(
                                    text = mode.label,
                                    fontWeight = if (mode == aspectRatioMode) FontWeight.Bold else FontWeight.Normal,
                                    color = if (mode == aspectRatioMode) primaryColor else MaterialTheme.colorScheme.onSurface
                                )
                            },
                            onClick = {
                                showAspectRatioDropdown = false
                                onSelectAspectRatio(mode)
                            }
                        )
                    }
                }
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

                PlayerSheet.SPEED -> {
                    Text(
                        text = stringResource(Res.string.playback_speed),
                        style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold),
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    val speeds = listOf(0.5f, 0.75f, 1.0f, 1.25f, 1.5f, 2.0f)
                    speeds.forEach { speed ->
                        val label = if (speed == 1.0f) stringResource(Res.string.speed_normal) else stringResource(Res.string.speed_format, speed.toString())
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { onEvent(PlayerUiEvent.SetPlaybackSpeed(speed)) }
                                .padding(vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            RadioButton(
                                selected = uiState.playbackSpeed == speed,
                                onClick = { onEvent(PlayerUiEvent.SetPlaybackSpeed(speed)) },
                                colors = RadioButtonDefaults.colors(selectedColor = MaterialTheme.colorScheme.primary)
                            )
                            Spacer(modifier = Modifier.width(12.dp))
                            Text(
                                text = label,
                                style = MaterialTheme.typography.bodyLarge,
                                color = MaterialTheme.colorScheme.onSurface
                            )
                        }
                    }
                }

                PlayerSheet.AUDIO_SUBTITLES -> {
                    Text(
                        text = stringResource(Res.string.audio_and_subtitles),
                        style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold),
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    Spacer(modifier = Modifier.height(16.dp))
                    if (uiState.availableAudioTracks.isNotEmpty()) {
                        Text(
                            text = stringResource(Res.string.audio_language),
                            style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                            color = MaterialTheme.colorScheme.primary
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        uiState.availableAudioTracks.forEach { track ->
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { onEvent(PlayerUiEvent.SelectAudioTrack(track)) }
                                    .padding(vertical = 8.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                RadioButton(
                                    selected = uiState.selectedAudioTrack == track,
                                    onClick = { onEvent(PlayerUiEvent.SelectAudioTrack(track)) },
                                    colors = RadioButtonDefaults.colors(selectedColor = MaterialTheme.colorScheme.primary)
                                )
                                Spacer(modifier = Modifier.width(12.dp))
                                Text(text = track, style = MaterialTheme.typography.bodyMedium)
                            }
                        }
                    }

                    if (uiState.availableSubtitleTracks.isNotEmpty()) {
                        Spacer(modifier = Modifier.height(16.dp))
                        Text(
                            text = stringResource(Res.string.subtitles),
                            style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                            color = MaterialTheme.colorScheme.primary
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        uiState.availableSubtitleTracks.forEach { sub ->
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { onEvent(PlayerUiEvent.SelectSubtitleTrack(sub)) }
                                    .padding(vertical = 8.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                RadioButton(
                                    selected = uiState.selectedSubtitleTrack == sub,
                                    onClick = { onEvent(PlayerUiEvent.SelectSubtitleTrack(sub)) },
                                    colors = RadioButtonDefaults.colors(selectedColor = MaterialTheme.colorScheme.primary)
                                )
                                Spacer(modifier = Modifier.width(12.dp))
                                Text(text = sub, style = MaterialTheme.typography.bodyMedium)
                            }
                        }
                    }
                }

                PlayerSheet.SETTINGS -> {
                    Text(
                        text = stringResource(Res.string.player_settings),
                        style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold),
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    Spacer(modifier = Modifier.height(16.dp))
                    val quality = uiState.availableQualities.firstOrNull() ?: "Auto"
                    Text(
                        text = stringResource(Res.string.streaming_quality, quality),
                        style = MaterialTheme.typography.bodyMedium
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "Aspect Ratio: ${uiState.aspectRatioMode.label}",
                        style = MaterialTheme.typography.bodyMedium
                    )
                    Spacer(modifier = Modifier.height(16.dp))
                    TextButton(
                        onClick = { onEvent(PlayerUiEvent.CloseSheet) },
                        modifier = Modifier.align(Alignment.End)
                    ) {
                        Text(stringResource(Res.string.done))
                    }
                }

                else -> {}
            }
        }
    }
}
