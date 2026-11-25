package me.meenagopal24.kmovie.feature.player.components

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import me.meenagopal24.kmovie.domain.movie.models.AdConfigData
import me.meenagopal24.kmovie.feature.player.AspectRatioMode

@Composable
expect fun VideoPlayerSurface(
    videoUrl: String,
    isPlaying: Boolean,
    isMuted: Boolean,
    playbackSpeed: Float,
    aspectRatioMode: AspectRatioMode,
    selectedAudioTrack: String = "",
    selectedSubtitleTrack: String = "",
    currentPositionMs: Long = 0L,
    seekToPositionMs: Long? = null,
    adTagUrl: String? = null,
    adConfig: AdConfigData? = null,
    onSeekHandled: (() -> Unit)? = null,
    onBufferingChanged: ((Boolean) -> Unit)? = null,
    onAdStateChanged: ((Boolean) -> Unit)? = null,
    onProgressUpdate: ((currentMs: Long, totalMs: Long) -> Unit)? = null,
    onTracksDiscovered: ((audio: List<String>, subs: List<String>) -> Unit)? = null,
    onPlaybackEnded: (() -> Unit)? = null,
    modifier: Modifier = Modifier
)
