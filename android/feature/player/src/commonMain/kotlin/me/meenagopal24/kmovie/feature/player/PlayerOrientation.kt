package me.meenagopal24.kmovie.feature.player

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable

@Stable
interface PlayerOrientationController {
    val isLandscapeReady: Boolean
    val isExiting: Boolean
    fun exitToPortrait(onReadyToPop: () -> Unit)
}

@Composable
expect fun rememberPlayerOrientationController(
    onSystemBack: () -> Unit
): PlayerOrientationController
