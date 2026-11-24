package me.meenagopal24.kmovie.feature.home.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val KMoviePrimaryAmber = Color(0xFFE5A00D)
val KMovieAmberVariant = Color(0xFFF5B01E)
val KMovieBackground = Color(0xFF101418)
val KMovieSurface = Color(0xFF1B2228)
val KMovieSurfaceVariant = Color(0xFF262E36)
val KMovieOnBackground = Color(0xFFE1E2E5)
val KMovieOnSurface = Color(0xFFE1E2E5)

private val KMovieDarkColorScheme = darkColorScheme(
    primary = KMoviePrimaryAmber,
    onPrimary = Color.Black,
    primaryContainer = KMovieAmberVariant,
    onPrimaryContainer = Color.Black,
    secondary = KMovieAmberVariant,
    onSecondary = Color.Black,
    background = KMovieBackground,
    onBackground = KMovieOnBackground,
    surface = KMovieSurface,
    onSurface = KMovieOnSurface,
    surfaceVariant = KMovieSurfaceVariant,
    onSurfaceVariant = Color(0xFFC4C7C8),
    outline = Color(0xFF444B52)
)

@Composable
fun KMovieTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = KMovieDarkColorScheme,
        content = content
    )
}
