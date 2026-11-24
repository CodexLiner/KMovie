package me.meenagopal24.kmovie.feature.player.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AspectRatio
import androidx.compose.material.icons.filled.Forward10
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.LockOpen
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Replay10
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import me.meenagopal24.kmovie.core.designsystem.components.KMovieDropdownMenu
import me.meenagopal24.kmovie.feature.player.AspectRatioMode
import me.meenagopal24.kmovie.resources.Res
import me.meenagopal24.kmovie.resources.aspect_ratio_title
import me.meenagopal24.kmovie.resources.forward_15s
import me.meenagopal24.kmovie.resources.play_or_pause
import me.meenagopal24.kmovie.resources.rewind_15s
import me.meenagopal24.kmovie.resources.unlock_controls
import org.jetbrains.compose.resources.stringResource

@Composable
fun PlayerFloatingControlDock(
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
