package me.meenagopal24.kmovie.core.designsystem.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import coil3.Image
import coil3.SingletonImageLoader
import coil3.compose.LocalPlatformContext
import coil3.request.ImageRequest
import coil3.request.SuccessResult
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

expect fun ImageRequest.Builder.configureForPixelExtraction(): ImageRequest.Builder
expect fun Image.extractSampledPixels(maxDimension: Int = 36): IntArray?

data class CinematicPalette(
    val primary: Color,
    val secondary: Color
)

private val extractedPaletteCache = mutableMapOf<String, CinematicPalette>()

/**
 * Curated cinematic hues used only as a fallback when no image URL is available
 * or before an image finishes loading.
 */
private val CINEMATIC_HUES = floatArrayOf(
    348f, 14f, 28f, 168f, 192f, 214f, 236f, 264f, 288f, 322f
)

fun extractCinematicPalette(seed: String, defaultColor: Color): CinematicPalette {
    if (seed.isBlank()) {
        return CinematicPalette(
            primary = defaultColor,
            secondary = defaultColor.copy(alpha = 0.85f)
        )
    }

    val hash = abs(seed.hashCode())
    val baseHue = CINEMATIC_HUES[hash % CINEMATIC_HUES.size]
    val hueJitter = ((hash / 11) % 14) - 7f
    val primaryHue = (baseHue + hueJitter + 360f) % 360f
    val secondaryHue = (primaryHue + 34f) % 360f

    val primarySat = 0.72f + ((hash % 16) / 100f)
    val primaryLight = 0.36f + (((hash / 7) % 10) / 100f)

    return CinematicPalette(
        primary = colorFromHsl(primaryHue, primarySat, primaryLight),
        secondary = colorFromHsl(secondaryHue, (primarySat + 0.06f).coerceAtMost(0.95f), (primaryLight + 0.08f).coerceAtMost(0.54f))
    )
}

fun extractCinematicColor(seed: String, defaultColor: Color): Color {
    return extractCinematicPalette(seed, defaultColor).primary
}

private data class ColorBucket(
    var count: Int = 0,
    var rSum: Long = 0,
    var gSum: Long = 0,
    var bSum: Long = 0
)

private data class ScoredColor(
    val color: Color,
    val hue: Float,
    val saturation: Float,
    val lightness: Float,
    val score: Float
)

/**
 * Extracts the top two distinct dominant/vibrant colors directly from image [pixels].
 */
fun extractPaletteFromPixels(pixels: IntArray, fallback: CinematicPalette): CinematicPalette {
    if (pixels.isEmpty()) return fallback

    val buckets = HashMap<Int, ColorBucket>(256)
    for (argb in pixels) {
        val alpha = (argb ushr 24) and 0xFF
        if (alpha < 128) continue

        val r = (argb ushr 16) and 0xFF
        val g = (argb ushr 8) and 0xFF
        val b = argb and 0xFF

        // Quantize to 4 bits per channel (4096 buckets)
        val key = ((r ushr 4) shl 8) or ((g ushr 4) shl 4) or (b ushr 4)
        val bucket = buckets.getOrPut(key) { ColorBucket() }
        bucket.count++
        bucket.rSum += r
        bucket.gSum += g
        bucket.bSum += b
    }

    val candidates = ArrayList<ScoredColor>()
    for (bucket in buckets.values) {
        val avgR = (bucket.rSum / bucket.count).toInt() / 255f
        val avgG = (bucket.gSum / bucket.count).toInt() / 255f
        val avgB = (bucket.bSum / bucket.count).toInt() / 255f

        val (h, s, l) = rgbToHsl(avgR, avgG, avgB)
        // Skip near-black, near-white, and desaturated grays so real image colors stand out
        if (l < 0.08f || l > 0.90f || s < 0.14f) continue

        val score = bucket.count.toFloat() * (0.35f + s * 1.8f)
        candidates.add(
            ScoredColor(
                color = Color(avgR, avgG, avgB, 1f),
                hue = h,
                saturation = s,
                lightness = l,
                score = score
            )
        )
    }

    if (candidates.isEmpty()) return fallback

    candidates.sortByDescending { it.score }
    val top = candidates.first()

    // Preserve the extracted hue while ensuring rich OTT visibility against dark backgrounds
    val primary = colorFromHsl(
        hue = top.hue,
        saturation = top.saturation.coerceIn(0.45f, 0.92f),
        lightness = top.lightness.coerceIn(0.32f, 0.52f)
    )

    val secondCandidate = candidates.firstOrNull { candidate ->
        hueDistance(candidate.hue, top.hue) >= 26f
    }

    val secondary = if (secondCandidate != null) {
        colorFromHsl(
            hue = secondCandidate.hue,
            saturation = secondCandidate.saturation.coerceIn(0.45f, 0.94f),
            lightness = secondCandidate.lightness.coerceIn(0.36f, 0.56f)
        )
    } else {
        colorFromHsl(
            hue = (top.hue + 32f) % 360f,
            saturation = (top.saturation + 0.06f).coerceIn(0.50f, 0.94f),
            lightness = (top.lightness + 0.08f).coerceIn(0.38f, 0.58f)
        )
    }

    return CinematicPalette(primary = primary, secondary = secondary)
}

@Composable
private fun rememberExtractedPalette(
    seedKey: String,
    fallbackColor: Color
): CinematicPalette {
    val fallbackPalette = remember(seedKey, fallbackColor) {
        extractCinematicPalette(seedKey, fallbackColor)
    }

    val platformContext = LocalPlatformContext.current
    var palette by remember(seedKey) {
        mutableStateOf(extractedPaletteCache[seedKey] ?: fallbackPalette)
    }

    LaunchedEffect(seedKey) {
        val cached = extractedPaletteCache[seedKey]
        if (cached != null) {
            palette = cached
            return@LaunchedEffect
        }

        if (seedKey.startsWith("http://") || seedKey.startsWith("https://")) {
            val extracted = withContext(Dispatchers.Default) {
                runCatching {
                    val loader = SingletonImageLoader.get(platformContext)
                    val request = ImageRequest.Builder(platformContext)
                        .data(seedKey)
                        .size(128)
                        .configureForPixelExtraction()
                        .build()
                    val result = loader.execute(request)
                    val pixels = (result as? SuccessResult)?.image?.extractSampledPixels(maxDimension = 36)
                    if (pixels != null) {
                        extractPaletteFromPixels(pixels, fallbackPalette)
                    } else {
                        null
                    }
                }.getOrNull()
            }
            if (extracted != null) {
                extractedPaletteCache[seedKey] = extracted
                palette = extracted
            }
        }
    }

    return palette
}

/**
 * Remembers an animated multi-stop vertical [Brush] using real colors extracted from [seedKey]
 * when it is an image URL, letting underlying hero artwork shine through.
 */
@Composable
fun rememberDynamicGradientBrush(
    seedKey: String,
    fallbackColor: Color = MaterialTheme.colorScheme.primary,
    backgroundColor: Color = MaterialTheme.colorScheme.background,
    animationDurationMs: Int = 800
): Brush {
    val palette = rememberExtractedPalette(seedKey = seedKey, fallbackColor = fallbackColor)

    val animatedPrimary by animateColorAsState(
        targetValue = palette.primary,
        animationSpec = tween(durationMillis = animationDurationMs),
        label = "dynamic_gradient_primary"
    )
    val animatedSecondary by animateColorAsState(
        targetValue = palette.secondary,
        animationSpec = tween(durationMillis = animationDurationMs),
        label = "dynamic_gradient_secondary"
    )

    return remember(animatedPrimary, animatedSecondary, backgroundColor) {
        Brush.verticalGradient(
            0.00f to animatedPrimary.copy(alpha = 0.34f),
            0.35f to animatedSecondary.copy(alpha = 0.18f),
            0.70f to backgroundColor.copy(alpha = 0.62f),
            0.88f to backgroundColor.copy(alpha = 0.90f),
            1.00f to backgroundColor
        )
    }
}

/**
 * Modifier extension that draws a layered, luminous OTT ambient gradient background
 * using real colors extracted from [seedKey] (image URL) when available.
 */
fun Modifier.dynamicGradient(
    seedKey: String,
    fallbackColor: Color? = null,
    backgroundColor: Color? = null,
    animationDurationMs: Int = 800
): Modifier = composed {
    val resolvedFallback = fallbackColor ?: MaterialTheme.colorScheme.primary
    val resolvedBackground = backgroundColor ?: MaterialTheme.colorScheme.background

    val palette = rememberExtractedPalette(seedKey = seedKey, fallbackColor = resolvedFallback)

    val animatedPrimary by animateColorAsState(
        targetValue = palette.primary,
        animationSpec = tween(durationMillis = animationDurationMs),
        label = "dynamic_gradient_bg_primary"
    )
    val animatedSecondary by animateColorAsState(
        targetValue = palette.secondary,
        animationSpec = tween(durationMillis = animationDurationMs),
        label = "dynamic_gradient_bg_secondary"
    )

    this
        .background(resolvedBackground)
        .drawWithCache {
            val verticalWash = Brush.verticalGradient(
                0.00f to animatedPrimary.copy(alpha = 0.58f),
                0.22f to animatedSecondary.copy(alpha = 0.32f),
                0.48f to animatedPrimary.copy(alpha = 0.14f),
                0.76f to resolvedBackground.copy(alpha = 0.92f),
                1.00f to resolvedBackground
            )

            val radialGlow = Brush.radialGradient(
                colors = listOf(
                    animatedSecondary.copy(alpha = 0.44f),
                    animatedPrimary.copy(alpha = 0.20f),
                    Color.Transparent
                ),
                center = Offset(x = size.width * 0.75f, y = size.height * 0.10f),
                radius = size.maxDimension * 0.65f
            )

            onDrawBehind {
                drawRect(brush = verticalWash)
                drawRect(brush = radialGlow)
            }
        }
}

@Composable
fun DynamicGradientContainer(
    seedKey: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    fallbackColor: Color = MaterialTheme.colorScheme.primary,
    backgroundColor: Color = MaterialTheme.colorScheme.background,
    content: @Composable BoxScope.() -> Unit
) {
    val bgModifier = if (enabled) {
        Modifier.dynamicGradient(
            seedKey = seedKey,
            fallbackColor = fallbackColor,
            backgroundColor = backgroundColor
        )
    } else {
        Modifier.background(backgroundColor)
    }

    Box(
        modifier = modifier
            .fillMaxSize()
            .then(bgModifier)
    ) {
        content()
    }
}

private fun hueDistance(a: Float, b: Float): Float {
    val diff = abs(a - b) % 360f
    return if (diff > 180f) 360f - diff else diff
}

private fun rgbToHsl(r: Float, g: Float, b: Float): Triple<Float, Float, Float> {
    val maxC = max(r, max(g, b))
    val minC = min(r, min(g, b))
    val l = (maxC + minC) / 2f
    if (maxC == minC) return Triple(0f, 0f, l)

    val d = maxC - minC
    val s = if (l > 0.5f) d / (2f - maxC - minC) else d / (maxC + minC)
    val h = when (maxC) {
        r -> ((g - b) / d + (if (g < b) 6f else 0f)) * 60f
        g -> ((b - r) / d + 2f) * 60f
        else -> ((r - g) / d + 4f) * 60f
    }
    return Triple(h, s, l)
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
