package me.meenagopal24.kmovie.feature.player.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import me.meenagopal24.kmovie.domain.movie.models.AdConfigData
import me.meenagopal24.kmovie.feature.player.AspectRatioMode

@Composable
actual fun VideoPlayerSurface(
    videoUrl: String,
    isPlaying: Boolean,
    isMuted: Boolean,
    playbackSpeed: Float,
    aspectRatioMode: AspectRatioMode,
    selectedAudioTrack: String,
    selectedSubtitleTrack: String,
    currentPositionMs: Long,
    seekToPositionMs: Long?,
    adTagUrl: String?,
    adConfig: AdConfigData?,
    onSeekHandled: (() -> Unit)?,
    onBufferingChanged: ((Boolean) -> Unit)?,
    onAdStateChanged: ((Boolean) -> Unit)?,
    onProgressUpdate: ((currentMs: Long, totalMs: Long) -> Unit)?,
    onTracksDiscovered: ((audio: List<String>, subs: List<String>) -> Unit)?,
    modifier: Modifier
) {
    Box(
        modifier = modifier
            .fillMaxSize()
            .background(Color.Black),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = "iOS Player Surface",
            color = Color.White.copy(alpha = 0.6f),
            style = MaterialTheme.typography.titleMedium
        )
    }
}
