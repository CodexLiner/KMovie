package me.meenagopal24.kmovie.core.designsystem.components

import coil3.BitmapImage
import coil3.Image
import coil3.request.ImageRequest

actual fun ImageRequest.Builder.configureForPixelExtraction(): ImageRequest.Builder = this

actual fun Image.extractSampledPixels(maxDimension: Int): IntArray? {
    val bitmapImage = this as? BitmapImage ?: return null
    val bitmap = bitmapImage.bitmap
    val width = bitmap.width
    val height = bitmap.height
    if (width <= 0 || height <= 0) return null

    val stepX = (width / maxDimension).coerceAtLeast(1)
    val stepY = (height / maxDimension).coerceAtLeast(1)
    val sampled = ArrayList<Int>((width / stepX + 1) * (height / stepY + 1))

    var y = 0
    while (y < height) {
        var x = 0
        while (x < width) {
            sampled.add(bitmap.getColor(x, y))
            x += stepX
        }
        y += stepY
    }
    return sampled.toIntArray()
}

