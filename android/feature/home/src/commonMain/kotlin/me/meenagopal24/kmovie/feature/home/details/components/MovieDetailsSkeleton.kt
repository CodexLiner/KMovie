package me.meenagopal24.kmovie.feature.home.details.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import me.meenagopal24.kmovie.core.designsystem.components.SkeletonBox

@Composable
fun MovieDetailsSkeleton() {
    Column(
        modifier = Modifier.fillMaxSize()
    ) {
        // Upper Backdrop Header (420.dp) with centered title & metadata at bottom
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(420.dp)
        ) {
            SkeletonBox(
                modifier = Modifier.fillMaxSize(),
                shape = RoundedCornerShape(0.dp)
            )

            Column(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp, vertical = 14.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                SkeletonBox(width = 220.dp, height = 30.dp)
                Spacer(modifier = Modifier.height(10.dp))
                SkeletonBox(width = 170.dp, height = 14.dp)
                Spacer(modifier = Modifier.height(10.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    SkeletonBox(width = 56.dp, height = 22.dp, shape = RoundedCornerShape(6.dp))
                    SkeletonBox(width = 52.dp, height = 22.dp, shape = RoundedCornerShape(6.dp))
                    SkeletonBox(width = 52.dp, height = 22.dp, shape = RoundedCornerShape(6.dp))
                }
            }
        }

        // Primary Full-Width Play Button Row
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            SkeletonBox(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
                shape = RoundedCornerShape(24.dp)
            )
        }

        Spacer(modifier = Modifier.height(4.dp))

        // Action Dock Row (Watchlist, Like, Share, More)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 6.dp),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically
        ) {
            repeat(4) {
                Column(
                    modifier = Modifier.padding(horizontal = 14.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    SkeletonBox(
                        modifier = Modifier.size(40.dp),
                        shape = CircleShape
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    SkeletonBox(width = 44.dp, height = 10.dp)
                }
            }
        }

        Spacer(modifier = Modifier.height(16.dp))

        // Overview Section
        Column(modifier = Modifier.padding(horizontal = 20.dp)) {
            SkeletonBox(width = 96.dp, height = 18.dp)
            Spacer(modifier = Modifier.height(10.dp))
            SkeletonBox(modifier = Modifier.fillMaxWidth().height(12.dp))
            Spacer(modifier = Modifier.height(6.dp))
            SkeletonBox(modifier = Modifier.fillMaxWidth(0.9f).height(12.dp))
            Spacer(modifier = Modifier.height(6.dp))
            SkeletonBox(modifier = Modifier.fillMaxWidth(0.65f).height(12.dp))

            Spacer(modifier = Modifier.height(22.dp))

            // Cast Row
            SkeletonBox(width = 110.dp, height = 18.dp)
            Spacer(modifier = Modifier.height(12.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                repeat(4) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        SkeletonBox(modifier = Modifier.size(64.dp), shape = CircleShape)
                        Spacer(modifier = Modifier.height(6.dp))
                        SkeletonBox(width = 56.dp, height = 10.dp)
                    }
                }
            }
        }
    }
}
