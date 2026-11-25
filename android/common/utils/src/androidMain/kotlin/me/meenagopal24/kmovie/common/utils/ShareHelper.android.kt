package me.meenagopal24.kmovie.common.utils

import android.content.Intent

actual object ShareHelper {
    actual fun shareText(text: String, chooserTitle: String) {
        runCatching {
            val context = UtilsApp.applicationContext
            val sendIntent = Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                putExtra(Intent.EXTRA_TEXT, text)
            }
            val chooser = Intent.createChooser(sendIntent, chooserTitle).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(chooser)
        }
    }
}

