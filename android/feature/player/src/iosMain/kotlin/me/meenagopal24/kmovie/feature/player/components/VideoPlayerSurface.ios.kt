package me.meenagopal24.kmovie.feature.player.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.interop.UIKitView
import kotlinx.cinterop.ExperimentalForeignApi
import me.meenagopal24.kmovie.domain.movie.models.AdConfigData
import me.meenagopal24.kmovie.feature.player.AspectRatioMode
import platform.AVFoundation.AVPlayer
import platform.AVFoundation.pause
import platform.AVFoundation.play
import platform.AVFoundation.seekToTime
import platform.AVFoundation.setVolume
import platform.AVKit.AVPlayerViewController
import platform.CoreMedia.CMTimeMake
import platform.Foundation.NSURL

@OptIn(ExperimentalForeignApi::class)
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
    onPlaybackEnded: (() -> Unit)?,
    modifier: Modifier,
) {
    val playerViewController = remember {
        AVPlayerViewController().apply {
            this.showsPlaybackControls = false
        }
    }

    LaunchedEffect(videoUrl) {
        if (videoUrl.isNotBlank()) {
            val url = NSURL.URLWithString(videoUrl)
            if (url != null) {
                val player = AVPlayer.playerWithURL(url)
                playerViewController.player = player
                if (isPlaying) player.play()
            }
        }
    }

    LaunchedEffect(isPlaying) {
        val player = playerViewController.player
        if (isPlaying) {
            player?.play()
        } else {
            player?.pause()
        }
    }

    LaunchedEffect(seekToPositionMs) {
        seekToPositionMs?.let { targetMs ->
            val cmTime = CMTimeMake(value = targetMs, timescale = 1000)
            playerViewController.player?.seekToTime(cmTime)
            onSeekHandled?.invoke()
        }
    }

    LaunchedEffect(isMuted) {
        playerViewController.player?.setVolume(if (isMuted) 0f else 1f)
    }

    DisposableEffect(playerViewController) {
        onDispose {
            playerViewController.player?.pause()
        }
    }

    Box(modifier = modifier.fillMaxSize().background(Color.Black)) {
        UIKitView(
            factory = {
                playerViewController.view
            },
            modifier = Modifier.fillMaxSize()
        )
    }
}
