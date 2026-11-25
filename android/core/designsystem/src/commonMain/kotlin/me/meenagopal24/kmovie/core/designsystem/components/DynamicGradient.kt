package me.meenagopal24.kmovie.core.designsystem.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import kotlin.math.abs

/**
 * Utility to generate a rich, dynamic, cinematic color accent from an image URL or string seed.
 */
fun extractCinematicColor(seed: String, defaultColor: Color): Color {
    if (seed.isBlank()) return defaultColor

    val hash = abs(seed.hashCode())
    val hue = (hash % 360).toFloat()
    val saturation = 0.70f + ((hash % 20) / 100f) // 0.70 - 0.90
    val lightness = 0.22f + ((hash % 15) / 100f)  // 0.22 - 0.37 (dark cinematic tone)

    return colorFromHsl(hue, saturation, lightness)
}

/**
 * Remembers an animated Brush that smoothly transitions between dynamic gradient colors
 * based on the current content/seed key (e.g. active movie ID or backdrop URL).
 */
@Composable
fun rememberDynamicGradientBrush(
    seedKey: String,
    fallbackColor: Color = MaterialTheme.colorScheme.primary,
    backgroundColor: Color = MaterialTheme.colorScheme.background,
    animationDurationMs: Int = 800
): Brush {
    val targetAccentColor = remember(seedKey, fallbackColor) {
        extractCinematicColor(seedKey, fallbackColor)
    }

    val animatedAccentColor by animateColorAsState(
        targetValue = targetAccentColor,
        animationSpec = tween(durationMillis = animationDurationMs),
        label = "dynamic_gradient_animation"
    )

    return remember(animatedAccentColor, backgroundColor) {
        Brush.verticalGradient(
            colors = listOf(
                animatedAccentColor.copy(alpha = 0.60f),
                animatedAccentColor.copy(alpha = 0.30f),
                backgroundColor.copy(alpha = 0.85f),
                backgroundColor
            )
        )
    }
}

/**
 * A container box that applies a dynamic smooth gradient background that animates
 * whenever [seedKey] changes (e.g., when swiping hero slides or opening movie details).
 */
@Composable
fun DynamicGradientContainer(
    seedKey: String,
    modifier: Modifier = Modifier,
    fallbackColor: Color = MaterialTheme.colorScheme.primary,
    backgroundColor: Color = MaterialTheme.colorScheme.background,
    content: @Composable BoxScope.() -> Unit
) {
    val gradientBrush = rememberDynamicGradientBrush(
        seedKey = seedKey,
        fallbackColor = fallbackColor,
        backgroundColor = backgroundColor
    )

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(backgroundColor)
            .background(gradientBrush)
    ) {
        content()
    }
}

private fun colorFromHsl(hue: Float, saturation: Float, lightness: Float): Color {
    val c = (1f - abs(2f * lightness - 1f)) * saturation
    val x = c * (1f - abs((hue / 60f) % 2f - 1f))
    val m = lightness - c / 2f

    val (r, g, b) = when {
        hue < 60f -> Triple(c, x, 0f)
        hue < 120f -> Triple(x, c, 0f)
        hue < 180f -> Triple(0f, c, x)
        hue < 240f -> Triple(0f, x, c)
        hue < 300f -> Triple(x, 0f, c)
        else -> Triple(c, 0f, x)
    }

    return Color(
        red = (r + m).coerceIn(0f, 1f),
        green = (g + m).coerceIn(0f, 1f),
        blue = (b + m).coerceIn(0f, 1f),
        alpha = 1.0f
    )
}
