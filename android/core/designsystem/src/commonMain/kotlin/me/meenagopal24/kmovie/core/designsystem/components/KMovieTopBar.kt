package me.meenagopal24.kmovie.core.designsystem.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.HazeStyle
import dev.chrisbanes.haze.HazeTint
import dev.chrisbanes.haze.hazeEffect

/**
 * Common Top Bar component used across all screens in the KMovie application.
 * Supports title text, brand logo fallback, navigation back button, custom navigation icon, and action slots.
 */
@Composable
fun KMovieTopBar(
    modifier: Modifier = Modifier,
    title: String? = null,
    onBackClick: (() -> Unit)? = null,
    navigationIcon: (@Composable () -> Unit)? = null,
    actions: (@Composable RowScope.() -> Unit)? = null,
    backgroundColor: Color = Color.Transparent,
    backgroundBrush: Brush? = Brush.verticalGradient(
        colors = listOf(
            Color.Black.copy(alpha = 0.65f),
            Color.Transparent,
        )
    ),
    contentColor: Color = Color.White,
) {
    val bgModifier = when {
        backgroundBrush != null -> Modifier.background(backgroundBrush)
        backgroundColor != Color.Transparent -> Modifier.background(backgroundColor)
        else -> Modifier
    }

    Box(
        modifier = modifier
            .fillMaxWidth()
            .then(bgModifier)
            .statusBarsPadding()
            .padding(horizontal = 8.dp, vertical = 6.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            if (navigationIcon != null) {
                navigationIcon()
            } else if (onBackClick != null) {
                IconButton(onClick = onBackClick) {
                    BackArrowIcon(
                        modifier = Modifier.size(20.dp),
                        color = contentColor
                    )
                }
            }

            if (!title.isNullOrEmpty()) {
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleLarge.copy(
                        fontWeight = FontWeight.SemiBold
                    ),
                    color = contentColor,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier
                        .padding(start = if (onBackClick != null || navigationIcon != null) 4.dp else 12.dp)
                        .weight(1f)
                )
            } else if (onBackClick == null && navigationIcon == null) {
                Text(
                    text = "KMOVIE",
                    style = MaterialTheme.typography.titleLarge.copy(
                        fontWeight = FontWeight.SemiBold,
                        letterSpacing = 2.sp
                    ),
                    color = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.padding(start = 12.dp)
                )
                Spacer(modifier = Modifier.weight(1f))
            } else {
                Spacer(modifier = Modifier.weight(1f))
            }

            if (actions != null) {
                actions()
            } else if (title.isNullOrEmpty() && onBackClick == null && navigationIcon == null) {
                Box(
                    modifier = Modifier
                        .padding(end = 8.dp)
                        .size(34.dp)
                        .clip(CircleShape)
                        .background(MaterialTheme.colorScheme.surfaceVariant),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = "K",
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Medium),
                        color = MaterialTheme.colorScheme.onSurface
                    )
                }
            }
        }
    }
}

private val TopBarFadeMaskBrush = Brush.verticalGradient(
    0.0f to Color.Black,
    0.58f to Color.Black,
    1.0f to Color.Transparent
)

private val TopBarHazeStyle = HazeStyle(
    backgroundColor = Color.Transparent,
    tint = HazeTint(Color(0xFF0E0E14).copy(alpha = 0.30f)),
    blurRadius = 10.dp
)

/**
 * Frosted-glass top-bar backdrop with a smooth bottom alpha fade (`DstIn`),
 * covering both the status bar and top app bar area.
 */
@Composable
fun KMovieTopBarBackdrop(
    hazeState: HazeState,
    isScrolled: Boolean,
    modifier: Modifier = Modifier,
    height: Dp = 112.dp,
) {
    val topBarAlpha by animateFloatAsState(
        targetValue = if (isScrolled) 1f else 0f,
        animationSpec = tween(durationMillis = 220)
    )

    Box(
        modifier = modifier
            .fillMaxWidth()
            .graphicsLayer {
                compositingStrategy = CompositingStrategy.Offscreen
            }
            .drawWithContent {
                drawContent()
                drawRect(
                    brush = TopBarFadeMaskBrush,
                    blendMode = BlendMode.DstIn
                )
            }
            .then(
                if (isScrolled) {
                    Modifier.hazeEffect(
                        state = hazeState,
                        style = TopBarHazeStyle
                    )
                } else {
                    Modifier
                }
            )
            .drawBehind {
                val alpha = topBarAlpha
                drawRect(
                    brush = Brush.verticalGradient(
                        0.0f to Color(0xFF0A0A0E).copy(alpha = 0.55f + (0.20f * alpha)),
                        0.60f to Color(0xFF14141C).copy(alpha = 0.30f * alpha),
                        1.0f to Color.Transparent
                    )
                )
            }
            .statusBarsPadding()
            .height(height)
    )
}
