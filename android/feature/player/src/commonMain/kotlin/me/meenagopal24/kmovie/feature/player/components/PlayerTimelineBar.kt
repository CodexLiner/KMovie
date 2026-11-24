package me.meenagopal24.kmovie.feature.player.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

@Composable
fun PlayerTimelineBar(
    currentPosMs: Long,
    totalDurationMs: Long,
    currentTimeFormatted: String,
    totalTimeFormatted: String,
    onSeek: (Long) -> Unit,
    modifier: Modifier = Modifier
) {
    var isScrubbing by remember { mutableStateOf(false) }
    var scrubPosMs by remember { mutableStateOf(0f) }

    val activeValue = if (isScrubbing) scrubPosMs else currentPosMs.toFloat()
    val totalRange = totalDurationMs.toFloat().coerceAtLeast(1f)
    val progressFraction = (activeValue / totalRange).coerceIn(0f, 1f)

    val primaryColor = MaterialTheme.colorScheme.primary
    val trackInactiveColor = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.25f)

    Column(modifier = modifier.fillMaxWidth()) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(24.dp)
                .pointerInput(totalRange) {
                    detectTapGestures { offset ->
                        val newFraction = (offset.x / size.width).coerceIn(0f, 1f)
                        val seekTarget = (newFraction * totalRange).toLong()
                        onSeek(seekTarget)
                    }
                }
                .pointerInput(totalRange) {
                    detectHorizontalDragGestures(
                        onDragStart = { offset ->
                            isScrubbing = true
                            val newFraction = (offset.x / size.width).coerceIn(0f, 1f)
                            scrubPosMs = newFraction * totalRange
                        },
                        onDragEnd = {
                            onSeek(scrubPosMs.toLong())
                            isScrubbing = false
                        },
                        onDragCancel = {
                            isScrubbing = false
                        },
                        onHorizontalDrag = { change, dragAmount ->
                            change.consume()
                            val width = size.width.toFloat()
                            if (width > 0) {
                                val deltaFraction = dragAmount / width
                                val currentFrac = (scrubPosMs / totalRange).coerceIn(0f, 1f)
                                val updatedFrac = (currentFrac + deltaFraction).coerceIn(0f, 1f)
                                scrubPosMs = updatedFrac * totalRange
                            }
                        }
                    )
                },
            contentAlignment = Alignment.Center
        ) {
            Canvas(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(if (isScrubbing) 5.dp else 3.dp)
                    .clip(RoundedCornerShape(2.dp))
            ) {
                val canvasWidth = size.width
                val canvasHeight = size.height
                val cornerRadius = CornerRadius(canvasHeight / 2, canvasHeight / 2)

                drawRoundRect(
                    color = trackInactiveColor,
                    size = Size(canvasWidth, canvasHeight),
                    cornerRadius = cornerRadius
                )

                val activeWidth = canvasWidth * progressFraction
                if (activeWidth > 0f) {
                    drawRoundRect(
                        brush = Brush.horizontalGradient(
                            colors = listOf(
                                primaryColor,
                                Color(0xFFFFD700)
                            ),
                            startX = 0f,
                            endX = canvasWidth
                        ),
                        size = Size(activeWidth, canvasHeight),
                        cornerRadius = cornerRadius
                    )
                }

                if (isScrubbing) {
                    drawCircle(
                        color = Color.White,
                        radius = canvasHeight * 1.5f,
                        center = Offset(activeWidth, canvasHeight / 2)
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(2.dp))

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 2.dp),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = if (isScrubbing) formatMsToTime(scrubPosMs.toLong()) else currentTimeFormatted,
                style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.SemiBold),
                color = if (isScrubbing) primaryColor else MaterialTheme.colorScheme.onBackground.copy(alpha = 0.9f)
            )

            Text(
                text = totalTimeFormatted,
                style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.SemiBold),
                color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.7f)
            )
        }
    }
}

private fun formatMsToTime(ms: Long): String {
    val totalSeconds = (ms / 1000).coerceAtLeast(0)
    val minutes = totalSeconds / 60
    val seconds = totalSeconds % 60
    val hours = minutes / 60
    return if (hours > 0) {
        val remMinutes = minutes % 60
        "${hours.toString().padStart(2, '0')}:${remMinutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}"
    } else {
        "${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}"
    }
}
