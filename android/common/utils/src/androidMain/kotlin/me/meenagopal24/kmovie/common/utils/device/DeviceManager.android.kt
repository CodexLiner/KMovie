package me.meenagopal24.kmovie.common.utils.device

import android.content.pm.PackageManager
import android.os.Build
import android.provider.Settings
import me.meenagopal24.kmovie.common.utils.UtilsApp

actual object DeviceManager {
    actual fun getDeviceId(): String {
        return runCatching {
            val context = UtilsApp.applicationContext
            val androidId = Settings.Secure.getString(context.contentResolver, Settings.Secure.ANDROID_ID)
            if (!androidId.isNullOrBlank() && androidId != "9774d56d682e549c") {
                "android_$androidId"
            } else {
                "android_device_${Build.MODEL.replace(" ", "_").lowercase()}"
            }
        }.getOrNull() ?: "android_phone_01"
    }

    actual fun getDeviceName(): String {
        return runCatching {
            val manufacturer = Build.MANUFACTURER.orEmpty().replaceFirstChar { it.uppercase() }
            val model = Build.MODEL.orEmpty()
            if (model.startsWith(manufacturer, ignoreCase = true)) {
                model
            } else {
                "$manufacturer $model".trim()
            }
        }.getOrNull()?.ifBlank { null } ?: "Android Phone"
    }

    actual fun getDeviceType(): String {
        return runCatching {
            val context = UtilsApp.applicationContext
            val pm = context.packageManager
            val isTv = pm.hasSystemFeature(PackageManager.FEATURE_LEANBACK) ||
                    pm.hasSystemFeature(PackageManager.FEATURE_TELEVISION)
            if (isTv) "ANDROID_TV" else "ANDROID_PHONE"
        }.getOrNull() ?: "ANDROID_PHONE"
    }
}
