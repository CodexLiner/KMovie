package me.meenagopal24.kmovie.feature.player.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.PlaylistPlay
import androidx.compose.material.icons.automirrored.filled.VolumeOff
import androidx.compose.material.icons.automirrored.filled.VolumeUp
import androidx.compose.material.icons.filled.Audiotrack
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Speed
import androidx.compose.material.icons.filled.Subtitles
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import me.meenagopal24.kmovie.core.designsystem.components.KMovieDropdownMenu
import me.meenagopal24.kmovie.resources.Res
import me.meenagopal24.kmovie.resources.audio_track
import me.meenagopal24.kmovie.resources.back
import me.meenagopal24.kmovie.resources.default_audio
import me.meenagopal24.kmovie.resources.episodes
import me.meenagopal24.kmovie.resources.mute
import me.meenagopal24.kmovie.resources.playback_speed
import me.meenagopal24.kmovie.resources.player_settings
import me.meenagopal24.kmovie.resources.quality_auto
import me.meenagopal24.kmovie.resources.quality_prefix
import me.meenagopal24.kmovie.resources.speed_format
import me.meenagopal24.kmovie.resources.speed_normal
import me.meenagopal24.kmovie.resources.subtitles
import me.meenagopal24.kmovie.resources.subtitles_off
import me.meenagopal24.kmovie.resources.unmute
import org.jetbrains.compose.resources.stringResource

@Composable
fun PlayerTopBar(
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
