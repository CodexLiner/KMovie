package me.meenagopal24.kmovie.feature.player.components

import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.pointer.PointerInputScope
import kotlin.math.abs

suspend fun PointerInputScope.detectPlayerTouch(
    isLocked: Boolean,
    onTap: () -> Unit,
    onDoubleTap: (Offset) -> Unit,
    onVerticalDragStart: (Offset) -> Unit,
    onVerticalDrag: (dragAmount: Float) -> Unit,
    onDragEnd: () -> Unit
) {
    var lastTapTime = 0L
    var lastTapOffset = Offset.Zero

    awaitEachGesture {
        val down = awaitFirstDown(requireUnconsumed = false)
        val pointerId = down.id
        val downPosition = down.position
        var isDrag = false

        while (true) {
            val event = awaitPointerEvent()
            val change = event.changes.firstOrNull { it.id == pointerId } ?: break

            if (!change.pressed) {
                if (isDrag) {
                    onDragEnd()
                } else {
                    val now = change.uptimeMillis
                    val timeSinceLastTap = now - lastTapTime
                    val distanceSinceLastTap = (change.position - lastTapOffset).getDistance()

                    if (timeSinceLastTap < 350L && distanceSinceLastTap < 120f) {
                        lastTapTime = 0L
                        onDoubleTap(change.position)
                    } else {
                        lastTapTime = now
                        lastTapOffset = change.position
                        onTap()
                    }
                }
                break
            } else {
                val dragDistanceY = change.position.y - downPosition.y
                val dragDistanceX = change.position.x - downPosition.x
                val touchSlop = viewConfiguration.touchSlop

                if (!isDrag && !isLocked) {
                    if (abs(dragDistanceY) > touchSlop && abs(dragDistanceY) > abs(dragDistanceX)) {
                        isDrag = true
                        onVerticalDragStart(downPosition)
                    }
                }

                if (isDrag) {
                    change.consume()
                    val deltaY = change.position.y - change.previousPosition.y
                    onVerticalDrag(deltaY)
                }
            }
        }
    }
}
