package me.meenagopal24.kmovie.feature.player.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Replay
import androidx.compose.material.icons.outlined.VideoLibrary
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil3.compose.AsyncImage
import me.meenagopal24.kmovie.core.network.models.NetworkClientConfig
import me.meenagopal24.kmovie.feature.player.PlayerSheet
import me.meenagopal24.kmovie.feature.player.PlayerUiEvent
import me.meenagopal24.kmovie.feature.player.PlayerUiState
import me.meenagopal24.kmovie.resources.Res
import me.meenagopal24.kmovie.resources.back
import me.meenagopal24.kmovie.resources.cancel
import me.meenagopal24.kmovie.resources.episodes
import me.meenagopal24.kmovie.resources.play_now
import me.meenagopal24.kmovie.resources.replay_video
import me.meenagopal24.kmovie.resources.suggestions_label
import me.meenagopal24.kmovie.resources.up_next_in
import me.meenagopal24.kmovie.resources.up_next_label
import org.jetbrains.compose.resources.stringResource

@Composable
fun PlayerUpNextOverlay(
    uiState: PlayerUiState,
    onEvent: (PlayerUiEvent) -> Unit,
    modifier: Modifier = Modifier
) {
    val nextEpisode = uiState.nextEpisode
    val nextSuggestion = uiState.nextSuggestion
    val hasNext = nextEpisode != null || nextSuggestion != null

    val previewTitle = nextEpisode?.title ?: nextSuggestion?.title.orEmpty()
    val previewSubtitle = nextEpisode?.overview?.takeIf { it.isNotBlank() }
        ?: nextEpisode?.duration?.takeIf { it.isNotBlank() }
        ?: nextSuggestion?.displayOverview?.takeIf { it.isNotBlank() }
        ?: ""
    val previewImage = nextEpisode?.thumbnailUrl
        ?: nextSuggestion?.fullBackdropUrl(NetworkClientConfig.baseUrl)
        ?: nextSuggestion?.fullPosterUrl(NetworkClientConfig.baseUrl)

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(Color.Black.copy(alpha = 0.86f))
            .navigationBarsPadding()
            .padding(horizontal = 28.dp, vertical = 20.dp)
    ) {
        IconButton(
            onClick = { onEvent(PlayerUiEvent.OnBackClick) },
            modifier = Modifier
                .align(Alignment.TopStart)
                .clip(CircleShape)
                .background(Color.White.copy(alpha = 0.12f))
        ) {
            Icon(
                imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                contentDescription = stringResource(Res.string.back),
                tint = Color.White
            )
        }

        Column(
            modifier = Modifier
                .align(Alignment.Center)
                .fillMaxWidth(0.82f),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            if (hasNext) {
                val countdownActive = !uiState.isAutoPlayCancelled
                val headerText = if (countdownActive) {
                    stringResource(Res.string.up_next_in, uiState.autoPlayCountdownSeconds)
                } else {
                    stringResource(Res.string.up_next_label)
                }

                Text(
                    text = headerText,
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                    color = MaterialTheme.colorScheme.primary
                )

                if (countdownActive) {
                    val fraction = (uiState.autoPlayCountdownSeconds / 10f).coerceIn(0f, 1f)
                    Box(
                        modifier = Modifier
                            .fillMaxWidth(0.45f)
                            .height(3.5.dp)
                            .clip(CircleShape)
                            .background(Color.White.copy(alpha = 0.2f))
                    ) {
                        Box(
                            modifier = Modifier
                                .fillMaxHeight()
                                .fillMaxWidth(fraction)
                                .clip(CircleShape)
                                .background(MaterialTheme.colorScheme.primary)
                        )
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(18.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .width(210.dp)
                            .height(118.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .border(1.dp, Color.White.copy(alpha = 0.18f), RoundedCornerShape(12.dp))
                            .background(MaterialTheme.colorScheme.surfaceVariant)
                    ) {
                        if (!previewImage.isNullOrBlank()) {
                            AsyncImage(
                                model = previewImage,
                                contentDescription = previewTitle,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxSize()
                            )
                        }
                    }

                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = previewTitle,
                            style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold),
                            color = Color.White,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis
                        )
                        if (previewSubtitle.isNotBlank()) {
                            Spacer(modifier = Modifier.height(6.dp))
                            Text(
                                text = previewSubtitle,
                                style = MaterialTheme.typography.bodySmall,
                                color = Color.White.copy(alpha = 0.78f),
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }
            }

            Row(
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                if (hasNext) {
                    Button(
                        onClick = { onEvent(PlayerUiEvent.PlayNextNow) },
                        shape = RoundedCornerShape(12.dp),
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
                            text = stringResource(Res.string.play_now),
                            fontWeight = FontWeight.Bold
                        )
                    }

                    if (!uiState.isAutoPlayCancelled) {
                        OutlinedButton(
                            onClick = { onEvent(PlayerUiEvent.CancelAutoPlay) },
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, Color.White.copy(alpha = 0.35f)),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = Color.White)
                        ) {
                            Icon(
                                imageVector = Icons.Default.Close,
                                contentDescription = null,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(stringResource(Res.string.cancel))
                        }
                    }
                }

                OutlinedButton(
                    onClick = { onEvent(PlayerUiEvent.ReplayVideo) },
                    shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(1.dp, Color.White.copy(alpha = 0.35f)),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = Color.White)
                ) {
                    Icon(
                        imageVector = Icons.Default.Replay,
                        contentDescription = null,
                        modifier = Modifier.size(16.dp)
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(stringResource(Res.string.replay_video))
                }

                if (uiState.hasEpisodes || uiState.hasSuggestions) {
                    OutlinedButton(
                        onClick = { onEvent(PlayerUiEvent.OpenSheet(PlayerSheet.EPISODES)) },
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, Color.White.copy(alpha = 0.35f)),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = Color.White)
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.VideoLibrary,
                            contentDescription = null,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = if (uiState.hasEpisodes) {
                                stringResource(Res.string.episodes)
                            } else {
                                stringResource(Res.string.suggestions_label)
                            }
                        )
                    }
                }
            }
        }
    }
}
