package me.meenagopal24.kmovie.feature.home.feed.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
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
        SkeletonBox(
            modifier = Modifier
                .fillMaxWidth()
                .height(420.dp),
            shape = RoundedCornerShape(0.dp)
        )

        Spacer(modifier = Modifier.height(16.dp))

        repeat(3) {
            Column(modifier = Modifier.padding(vertical = 12.dp)) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    SkeletonBox(width = 140.dp, height = 22.dp)
                    SkeletonBox(width = 50.dp, height = 16.dp)
                }

                Spacer(modifier = Modifier.height(12.dp))

                Row(
                    modifier = Modifier.padding(horizontal = 16.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    repeat(3) {
                        Column(modifier = Modifier.width(135.dp)) {
                            SkeletonBox(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(190.dp),
                                shape = RoundedCornerShape(12.dp)
                            )
                            Spacer(modifier = Modifier.height(8.dp))
                            SkeletonBox(width = 110.dp, height = 14.dp)
                            Spacer(modifier = Modifier.height(4.dp))
                            SkeletonBox(width = 70.dp, height = 10.dp)
                        }
                    }
                }
            }
        }
    }
}
