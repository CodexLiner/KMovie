package me.meenagopal24.kmovie.core.designsystem.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Bookmark
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.outlined.BookmarkBorder
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.HazeStyle
import dev.chrisbanes.haze.HazeTint
import dev.chrisbanes.haze.hazeEffect

data class KMovieBottomNavItem(
    val label: String,
    val icon: ImageVector,
    val unselectedIcon: ImageVector = icon,
    val selected: Boolean,
    val onClick: () -> Unit
)

private val BottomBarHazeStyle = HazeStyle(
    backgroundColor = Color.Transparent,
    tint = HazeTint(Color(0xFF14141C).copy(alpha = 0.35f)),
    blurRadius = 14.dp
)

@Composable
fun KMovieBottomBar(
    items: List<KMovieBottomNavItem>,
    modifier: Modifier = Modifier,
    hazeState: HazeState? = null,
) {
    val pillShape = RoundedCornerShape(32.dp)

    Box(
        modifier = modifier
            .fillMaxWidth()
            .navigationBarsPadding()
            .padding(horizontal = 24.dp, vertical = 14.dp),
        contentAlignment = Alignment.Center
    ) {
        Row(
            modifier = Modifier
                .width(240.dp)
                .height(58.dp)
                .shadow(
                    elevation = 20.dp,
                    shape = pillShape,
                    ambientColor = Color.Black.copy(alpha = 0.7f),
                    spotColor = Color.Black.copy(alpha = 0.8f)
                )
                .clip(pillShape)
                .then(
                    if (hazeState != null) {
                        Modifier.hazeEffect(
                            state = hazeState,
                            style = BottomBarHazeStyle
                        )
                    } else {
                        Modifier
                    }
                )
                .background(
                    Brush.verticalGradient(
                        colors = if (hazeState != null) {
                            listOf(
                                Color(0xFF22222B).copy(alpha = 0.40f),
                                Color(0xFF141419).copy(alpha = 0.55f)
                            )
                        } else {
                            listOf(
                                Color(0xFF22222B).copy(alpha = 0.80f),
                                Color(0xFF141419).copy(alpha = 0.90f)
                            )
                        }
                    )
                )
                .border(
                    width = 1.dp,
                    brush = Brush.verticalGradient(
                        colors = listOf(
                            Color.White.copy(alpha = 0.24f),
                            Color.White.copy(alpha = 0.06f)
                        )
                    ),
                    shape = pillShape
                )
                .padding(horizontal = 8.dp, vertical = 6.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            items.forEach { item ->
                val activeColor = MaterialTheme.colorScheme.primary
                val inactiveColor = Color.White.copy(alpha = 0.65f)
                val tint by animateColorAsState(
                    targetValue = if (item.selected) activeColor else inactiveColor,
                    animationSpec = tween(220),
                    label = "floating_nav_tint"
                )
                val pillBg by animateColorAsState(
                    targetValue = if (item.selected) activeColor.copy(alpha = 0.16f) else Color.Transparent,
                    animationSpec = tween(220),
                    label = "floating_nav_bg"
                )

                Box(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight()
                        .clip(RoundedCornerShape(24.dp))
                        .background(pillBg)
                        .then(
                            if (item.selected) {
                                Modifier.border(
                                    width = 0.5.dp,
                                    color = activeColor.copy(alpha = 0.35f),
                                    shape = RoundedCornerShape(24.dp)
                                )
                            } else Modifier
                        )
                        .clickable(
                            interactionSource = remember { MutableInteractionSource() },
                            indication = null,
                            onClick = item.onClick
                        ),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = if (item.selected) item.icon else item.unselectedIcon,
                        contentDescription = item.label,
                        tint = tint,
                        modifier = Modifier.size(23.dp)
                    )
                }
            }
        }
    }
}

object KMovieBottomIcons {
    val Home = Icons.Filled.Home
    val HomeOutlined = Icons.Outlined.Home
    val Search = Icons.Filled.Search
    val SearchOutlined = Icons.Outlined.Search
    val MyList = Icons.Filled.Bookmark
    val MyListOutlined = Icons.Outlined.BookmarkBorder
    val Profile = Icons.Filled.Person
    val ProfileOutlined = Icons.Outlined.Person
}
