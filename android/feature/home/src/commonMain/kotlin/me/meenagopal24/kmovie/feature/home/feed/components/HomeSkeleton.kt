package me.meenagopal24.kmovie.feature.home.feed.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import me.meenagopal24.kmovie.core.designsystem.components.SkeletonBox

@Composable
fun HomeSkeleton() {
    Column(
        modifier = Modifier.fillMaxSize()
    ) {
        // Hero Carousel Skeleton (540.dp) with centered bottom metadata & action buttons
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(540.dp)
        ) {
            SkeletonBox(
                modifier = Modifier.fillMaxSize(),
                shape = RoundedCornerShape(0.dp)
            )

            Column(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .fillMaxWidth()
                    .padding(horizontal = 24.dp, vertical = 20.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                SkeletonBox(width = 210.dp, height = 28.dp)
                Spacer(modifier = Modifier.height(10.dp))
                SkeletonBox(width = 150.dp, height = 14.dp)
                Spacer(modifier = Modifier.height(16.dp))
                Row(
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    SkeletonBox(width = 140.dp, height = 42.dp, shape = RoundedCornerShape(21.dp))
                    SkeletonBox(width = 110.dp, height = 42.dp, shape = RoundedCornerShape(21.dp))
                }
                Spacer(modifier = Modifier.height(14.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    SkeletonBox(width = 18.dp, height = 6.dp, shape = CircleShape)
                    SkeletonBox(width = 6.dp, height = 6.dp, shape = CircleShape)
                    SkeletonBox(width = 6.dp, height = 6.dp, shape = CircleShape)
                }
            }
        }

        Spacer(modifier = Modifier.height(10.dp))

        // Category Filter Chips Row
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 6.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            listOf(52.dp, 72.dp, 68.dp, 70.dp, 64.dp).forEach { chipWidth ->
                SkeletonBox(
                    width = chipWidth,
                    height = 32.dp,
                    shape = RoundedCornerShape(16.dp)
                )
            }
        }

        Spacer(modifier = Modifier.height(8.dp))

        // Carousel Sections matching MovieCardItem (125.dp x 185.dp)
        repeat(2) {
            Column(modifier = Modifier.padding(vertical = 8.dp)) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    SkeletonBox(width = 140.dp, height = 20.dp)
                    SkeletonBox(width = 48.dp, height = 14.dp)
                }

                Spacer(modifier = Modifier.height(10.dp))

                Row(
                    modifier = Modifier.padding(horizontal = 16.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    repeat(3) {
                        Column(modifier = Modifier.width(125.dp)) {
                            SkeletonBox(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(185.dp),
                                shape = RoundedCornerShape(12.dp)
                            )
                            Spacer(modifier = Modifier.height(6.dp))
                            SkeletonBox(width = 100.dp, height = 13.dp)
                        }
                    }
                }
            }
        }
    }
}
