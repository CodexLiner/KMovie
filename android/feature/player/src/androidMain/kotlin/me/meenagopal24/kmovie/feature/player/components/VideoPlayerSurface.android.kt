package me.meenagopal24.kmovie.feature.player.components

import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import android.content.pm.ActivityInfo
import android.net.Uri
import androidx.annotation.OptIn
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.PlaybackParameters
import androidx.media3.common.Player
import androidx.media3.common.Tracks
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.DefaultRenderersFactory
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.ima.ImaAdsLoader
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory
import androidx.media3.ui.AspectRatioFrameLayout
import androidx.media3.ui.PlayerView
import kotlinx.coroutines.delay
import me.meenagopal24.kmovie.domain.movie.models.AdConfigData
import me.meenagopal24.kmovie.feature.player.AspectRatioMode
import kotlin.time.Duration.Companion.milliseconds

@OptIn(UnstableApi::class)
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
    modifier: Modifier
) {
    val context = LocalContext.current
    val applicationContext = context.applicationContext
    val lifecycleOwner = LocalLifecycleOwner.current

    var playerViewRef by remember { mutableStateOf<PlayerView?>(null) }

    val imaAdsLoader = remember(applicationContext) {
        ImaAdsLoader.Builder(applicationContext).build()
    }

    val exoPlayer = remember(applicationContext, imaAdsLoader) {
        val renderersFactory = DefaultRenderersFactory(applicationContext).apply {
            setEnableDecoderFallback(true)
        }
        val mediaSourceFactory = DefaultMediaSourceFactory(applicationContext).apply {
            setLocalAdInsertionComponents(
                { imaAdsLoader },
                { playerViewRef }
            )
        }

        ExoPlayer.Builder(applicationContext, renderersFactory)
            .setMediaSourceFactory(mediaSourceFactory)
            .build().apply {
                repeatMode = Player.REPEAT_MODE_OFF
                playWhenReady = true
            }
    }

    DisposableEffect(imaAdsLoader, exoPlayer) {
        imaAdsLoader.setPlayer(exoPlayer)
        onDispose {
            imaAdsLoader.setPlayer(null)
            imaAdsLoader.release()
        }
    }

    DisposableEffect(lifecycleOwner, exoPlayer) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_PAUSE, Lifecycle.Event.ON_STOP -> {
                    exoPlayer.pause()
                }
                Lifecycle.Event.ON_RESUME -> {
                    if (isPlaying) {
                        exoPlayer.play()
                    }
                }
                else -> {}
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose {
            lifecycleOwner.lifecycle.removeObserver(observer)
        }
    }

    DisposableEffect(exoPlayer) {
        val listener = object : Player.Listener {
            override fun onTracksChanged(tracks: Tracks) {
                val audioList = mutableListOf<String>()
                val subList = mutableListOf<String>("Off")

                for (group in tracks.groups) {
                    when (group.type) {
                        C.TRACK_TYPE_AUDIO -> {
                            for (i in 0 until group.length) {
                                val format = group.getTrackFormat(i)
                                val name = format.label ?: format.language ?: "Audio ${i + 1}"
                                if (name !in audioList) audioList.add(name)
                            }
                        }
                        C.TRACK_TYPE_TEXT -> {
                            for (i in 0 until group.length) {
                                val format = group.getTrackFormat(i)
                                val name = format.label ?: format.language ?: "Subtitle ${i + 1}"
                                if (name !in subList) subList.add(name)
                            }
                        }
                    }
                }
                if (audioList.isNotEmpty() || subList.size > 1) {
                    onTracksDiscovered?.invoke(audioList, subList)
                }
            }

            override fun onPositionDiscontinuity(
                oldPosition: Player.PositionInfo,
                newPosition: Player.PositionInfo,
                reason: Int
            ) {
                onAdStateChanged?.invoke(exoPlayer.isPlayingAd)
            }

            override fun onPlaybackStateChanged(playbackState: Int) {
                val isAd = exoPlayer.isPlayingAd
                onAdStateChanged?.invoke(isAd)

                val isBuffering = (playbackState == Player.STATE_BUFFERING || playbackState == Player.STATE_IDLE) && !isAd
                onBufferingChanged?.invoke(isBuffering)
                if (playbackState == Player.STATE_READY && exoPlayer.duration > 0 && !isAd) {
                    onProgressUpdate?.invoke(exoPlayer.currentPosition, exoPlayer.duration)
                }
                if (playbackState == Player.STATE_ENDED && !isAd) {
                    onPlaybackEnded?.invoke()
                }
            }
        }
        exoPlayer.addListener(listener)
        onDispose {
            exoPlayer.removeListener(listener)
            exoPlayer.release()
        }
    }

    DisposableEffect(context) {
        val activity = context.findActivity()
        val originalOrientation = activity?.requestedOrientation ?: ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
        activity?.requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE

        val window = activity?.window
        if (window != null) {
            WindowCompat.setDecorFitsSystemWindows(window, false)
            val controller = WindowInsetsControllerCompat(window, window.decorView)
            controller.hide(WindowInsetsCompat.Type.systemBars())
            controller.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        }

        onDispose {
            activity?.requestedOrientation = originalOrientation
            if (window != null) {
                WindowCompat.setDecorFitsSystemWindows(window, true)
                val controller = WindowInsetsControllerCompat(window, window.decorView)
                controller.show(WindowInsetsCompat.Type.systemBars())
            }
        }
    }

    LaunchedEffect(videoUrl, adTagUrl, adConfig) {
        if (videoUrl.isNotBlank()) {
            val currentUri = exoPlayer.currentMediaItem?.localConfiguration?.uri?.toString()
            if (currentUri != videoUrl || exoPlayer.playbackState == Player.STATE_IDLE) {
                val isHls = videoUrl.contains(".m3u8", ignoreCase = true) ||
                        videoUrl.contains("format=m3u8", ignoreCase = true) ||
                        videoUrl.contains("type=hls", ignoreCase = true)

                val mediaItemBuilder = if (isHls) {
                    MediaItem.Builder()
                        .setUri(videoUrl)
                        .setMimeType(MimeTypes.APPLICATION_M3U8)
                } else {
                    MediaItem.Builder().setUri(videoUrl)
                }

                val resolvedAdTagUrl = adConfig?.adTagUrl?.takeIf { it.isNotBlank() } ?: adTagUrl?.takeIf { it.isNotBlank() }
                val isAdEnabled = (adConfig == null || adConfig.enabled) && !resolvedAdTagUrl.isNullOrBlank()

                if (isAdEnabled && !resolvedAdTagUrl.isNullOrBlank()) {
                    mediaItemBuilder.setAdsConfiguration(
                        MediaItem.AdsConfiguration.Builder(Uri.parse(resolvedAdTagUrl)).build()
                    )
                }

                val mediaItem = mediaItemBuilder.build()
                exoPlayer.setMediaItem(mediaItem)
                val initialPos = seekToPositionMs ?: currentPositionMs
                if (initialPos > 0) {
                    exoPlayer.seekTo(initialPos)
                }
                exoPlayer.prepare()
                exoPlayer.playWhenReady = isPlaying
            }
        }
    }

    LaunchedEffect(isPlaying) {
        if (isPlaying) {
            if (exoPlayer.playbackState == Player.STATE_ENDED) {
                exoPlayer.seekTo(0)
            }
            exoPlayer.play()
        } else {
            exoPlayer.pause()
        }
    }

    LaunchedEffect(isPlaying) {
        while (isPlaying) {
            if (exoPlayer.playbackState == Player.STATE_READY && exoPlayer.duration > 0 && !exoPlayer.isPlayingAd) {
                onProgressUpdate?.invoke(exoPlayer.currentPosition, exoPlayer.duration)
            }
            delay(500.milliseconds)
        }
    }

    LaunchedEffect(seekToPositionMs) {
        seekToPositionMs?.let { targetMs ->
            if (!exoPlayer.isPlayingAd) {
                exoPlayer.seekTo(targetMs)
            }
            onSeekHandled?.invoke()
        }
    }

    LaunchedEffect(isMuted) {
        exoPlayer.volume = if (isMuted) 0f else 1f
    }

    LaunchedEffect(playbackSpeed) {
        exoPlayer.playbackParameters = PlaybackParameters(playbackSpeed)
    }

    LaunchedEffect(selectedAudioTrack) {
        if (selectedAudioTrack.isNotBlank()) {
            val langCode = selectedAudioTrack.split(" ", "-", "[").firstOrNull()?.lowercase() ?: selectedAudioTrack.lowercase()
            exoPlayer.trackSelectionParameters = exoPlayer.trackSelectionParameters
                .buildUpon()
                .setPreferredAudioLanguage(langCode)
                .build()
        }
    }

    LaunchedEffect(selectedSubtitleTrack) {
        val isDisabled = selectedSubtitleTrack.isBlank() ||
                selectedSubtitleTrack.equals("Off", ignoreCase = true) ||
                selectedSubtitleTrack.equals("None", ignoreCase = true)

        exoPlayer.trackSelectionParameters = exoPlayer.trackSelectionParameters
            .buildUpon()
            .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, isDisabled)
            .apply {
                if (!isDisabled) {
                    setPreferredTextLanguage(selectedSubtitleTrack.lowercase())
                }
            }
            .build()
    }

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(Color.Black)
    ) {
        AndroidView(
            factory = { ctx ->
                PlayerView(ctx).apply {
                    player = exoPlayer
                    useController = false
                    keepScreenOn = true
                    resizeMode = aspectRatioMode.toResizeMode()
                    playerViewRef = this
                }
            },
            update = { playerView ->
                playerView.resizeMode = aspectRatioMode.toResizeMode()
                playerView.keepScreenOn = true
                playerViewRef = playerView
            },
            modifier = Modifier.fillMaxSize()
        )
    }
}

@OptIn(UnstableApi::class)
private fun AspectRatioMode.toResizeMode(): Int = when (this) {
    AspectRatioMode.FIT -> AspectRatioFrameLayout.RESIZE_MODE_FIT
    AspectRatioMode.CROP -> AspectRatioFrameLayout.RESIZE_MODE_ZOOM
    AspectRatioMode.FILL, AspectRatioMode.STRETCH -> AspectRatioFrameLayout.RESIZE_MODE_FILL
}

private tailrec fun Context.findActivity(): Activity? = when (this) {
    is Activity -> this
    is ContextWrapper -> baseContext.findActivity()
    else -> null
}
