package me.meenagopal24.kmovie.feature.player

import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import android.media.AudioManager
import android.provider.Settings
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext

@Composable
actual fun rememberPlayerGestureController(): PlayerGestureState {
    val context = LocalContext.current
    val activity = remember(context) { context.findActivity() }
    val audioManager = remember(context) { context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager }

    val initialBrightness = remember(activity) {
        val curr = activity?.window?.attributes?.screenBrightness ?: -1f
        if (curr >= 0f) curr
        else {
            runCatching {
                Settings.System.getInt(context.contentResolver, Settings.System.SCREEN_BRIGHTNESS) / 255f
            }.getOrDefault(0.5f)
        }
    }

    val initialVolume = remember(audioManager) {
        audioManager?.let { am ->
            val max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC)
            if (max > 0) am.getStreamVolume(AudioManager.STREAM_MUSIC).toFloat() / max else 0.5f
        } ?: 0.5f
    }

    return remember(activity, audioManager, initialBrightness, initialVolume) {
        PlayerGestureState(
            initialBrightness = initialBrightness,
            initialVolume = initialVolume,
            onBrightnessChange = { level ->
                activity?.window?.attributes = activity?.window?.attributes?.apply {
                    screenBrightness = level.coerceIn(0.01f, 1.0f)
                }
            },
            onVolumeChange = { level ->
                audioManager?.let { am ->
                    val maxVol = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC)
                    val targetVol = (level * maxVol).toInt()
                    am.setStreamVolume(AudioManager.STREAM_MUSIC, targetVol, 0)
                }
            }
        )
    }
}

private tailrec fun Context.findActivity(): Activity? = when (this) {
    is Activity -> this
    is ContextWrapper -> baseContext.findActivity()
    else -> null
}
