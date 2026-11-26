package me.meenagopal24.kmovie.core.designsystem.components

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember

actual class GoogleSignInLauncher {
    actual suspend fun launch(serverClientId: String): Result<String> {
        return Result.failure(UnsupportedOperationException("Google Sign-In is not configured on iOS"))
    }
}

@Composable
actual fun rememberGoogleSignInLauncher(): GoogleSignInLauncher {
    return remember { GoogleSignInLauncher() }
}
