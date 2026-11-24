package me.meenagopal24.kmovie.feature.player

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember

@Composable
actual fun rememberPlayerGestureController(): PlayerGestureState {
    return remember { PlayerGestureState() }
}
