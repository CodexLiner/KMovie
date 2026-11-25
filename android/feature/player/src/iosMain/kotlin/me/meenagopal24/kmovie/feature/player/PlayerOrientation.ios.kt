package me.meenagopal24.kmovie.feature.player

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember

@Composable
actual fun rememberPlayerOrientationController(
    onSystemBack: () -> Unit
): PlayerOrientationController {
    return remember {
        object : PlayerOrientationController {
            override val isLandscapeReady: Boolean = true
            override val isExiting: Boolean = false
            override fun exitToPortrait(onReadyToPop: () -> Unit) {
                onReadyToPop()
            }
        }
    }
}
