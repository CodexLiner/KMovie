package me.meenagopal24.kmovie.feature.player

import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import android.content.pm.ActivityInfo
import android.content.res.Configuration
import androidx.activity.compose.BackHandler
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
actual fun rememberPlayerOrientationController(
    onSystemBack: () -> Unit
): PlayerOrientationController {
    val context = LocalContext.current
    val configuration = LocalConfiguration.current
    val scope = rememberCoroutineScope()
    val isLandscape = configuration.orientation == Configuration.ORIENTATION_LANDSCAPE
    var fallbackReady by remember { mutableStateOf(false) }
    var isExiting by remember { mutableStateOf(false) }

    val activity = remember(context) { context.findActivity() }
    val originalOrientation = remember(activity) {
        activity?.requestedOrientation ?: ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
    }

    LaunchedEffect(Unit) {
        delay(350)
        fallbackReady = true
    }

    val restoreOrientation = remember(activity, originalOrientation) {
        {
            activity?.requestedOrientation = originalOrientation
            val window = activity?.window
            if (window != null) {
                WindowCompat.setDecorFitsSystemWindows(window, true)
                val controller = WindowInsetsControllerCompat(window, window.decorView)
                controller.show(WindowInsetsCompat.Type.systemBars())
            }
        }
    }

    DisposableEffect(activity) {
        activity?.requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
        val window = activity?.window
        if (window != null) {
            WindowCompat.setDecorFitsSystemWindows(window, false)
            val controller = WindowInsetsControllerCompat(window, window.decorView)
            controller.hide(WindowInsetsCompat.Type.systemBars())
            controller.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        }

        onDispose {
            restoreOrientation()
        }
    }

    BackHandler(enabled = !isExiting) {
        onSystemBack()
    }

    return remember(isLandscape, fallbackReady, isExiting, restoreOrientation) {
        object : PlayerOrientationController {
            override val isLandscapeReady: Boolean
                get() = !isExiting && (isLandscape || fallbackReady)

            override val isExiting: Boolean
                get() = isExiting

            override fun exitToPortrait(onReadyToPop: () -> Unit) {
                if (isExiting) return
                isExiting = true
                restoreOrientation()
                scope.launch {
                    delay(140)
                    onReadyToPop()
                }
            }
        }
    }
}

private tailrec fun Context.findActivity(): Activity? = when (this) {
    is Activity -> this
    is ContextWrapper -> baseContext.findActivity()
    else -> null
}
