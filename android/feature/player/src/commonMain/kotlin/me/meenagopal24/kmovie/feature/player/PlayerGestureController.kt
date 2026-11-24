package me.meenagopal24.kmovie.feature.player

import androidx.compose.runtime.Composable

data class PlayerGestureState(
    val initialBrightness: Float = 0.5f,
    val initialVolume: Float = 0.5f,
    val onBrightnessChange: (Float) -> Unit = {},
    val onVolumeChange: (Float) -> Unit = {}
)

@Composable
expect fun rememberPlayerGestureController(): PlayerGestureState
