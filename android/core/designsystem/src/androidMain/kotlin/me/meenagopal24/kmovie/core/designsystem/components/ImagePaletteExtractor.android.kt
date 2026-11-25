package me.meenagopal24.kmovie.core.designsystem.components

import android.graphics.Bitmap
import coil3.Image
import coil3.request.ImageRequest
import coil3.request.allowHardware
import coil3.toBitmap

actual fun ImageRequest.Builder.configureForPixelExtraction(): ImageRequest.Builder {
    return allowHardware(false)
}

actual fun Image.extractSampledPixels(maxDimension: Int): IntArray? {
    return runCatching {
        val bitmap = toBitmap()
        val width = bitmap.width.coerceAtLeast(1)
        val height = bitmap.height.coerceAtLeast(1)
        val scale = maxDimension.toFloat() / maxOf(width, height).toFloat()
        val targetW = (width * scale).toInt().coerceAtLeast(1)
        val targetH = (height * scale).toInt().coerceAtLeast(1)

        val sampled = if (width > maxDimension || height > maxDimension) {
            Bitmap.createScaledBitmap(bitmap, targetW, targetH, true)
        } else {
            bitmap
        }

        val pixels = IntArray(sampled.width * sampled.height)
        sampled.getPixels(pixels, 0, sampled.width, 0, 0, sampled.width, sampled.height)
        if (sampled !== bitmap) {
            sampled.recycle()
        }
        pixels
    }.getOrNull()
}

