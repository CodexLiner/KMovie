package me.meenagopal24.kmovie.core.designsystem.components

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

fun Modifier.shimmer(): Modifier = composed {
    val transition = rememberInfiniteTransition(label = "shimmer")
    val progress by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 1350, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "shimmer_progress"
    )

    val baseColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f)
    val midHighlight = lerp(baseColor, Color.White, 0.06f)
    val peakHighlight = lerp(baseColor, Color.White, 0.12f)

    val shimmerColors = listOf(
        baseColor,
        midHighlight,
        peakHighlight,
        midHighlight,
        baseColor
    )

    drawBehind {
        val bandWidth = (size.width * 1.1f).coerceAtLeast(320f)
        val totalTravel = size.width + bandWidth * 2f
        val startX = -bandWidth + totalTravel * progress

        val brush = Brush.horizontalGradient(
            colors = shimmerColors,
            startX = startX,
            endX = startX + bandWidth
        )
        drawRect(brush = brush)
    }
}

@Composable
fun SkeletonBox(
    modifier: Modifier = Modifier,
    width: Dp? = null,
    height: Dp? = null,
    shape: Shape = RoundedCornerShape(8.dp)
) {
    var boxModifier = modifier
        .clip(shape)
        .shimmer()
        .border(0.5.dp, Color.White.copy(alpha = 0.06f), shape)

    if (width != null) boxModifier = boxModifier.width(width)
    if (height != null) boxModifier = boxModifier.height(height)

    Box(modifier = boxModifier)
}
