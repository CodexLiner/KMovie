package me.meenagopal24.kmovie.common.utils.device

import platform.UIKit.UIDevice

actual object DeviceManager {
    actual fun getDeviceId(): String {
        val identifier = UIDevice.currentDevice.identifierForVendor?.UUIDString
        return if (!identifier.isNullOrBlank()) {
            "ios_$identifier"
        } else {
            "ios_device_01"
        }
    }

    actual fun getDeviceName(): String {
        return UIDevice.currentDevice.name.ifBlank { "iPhone" }
    }

    actual fun getDeviceType(): String {
        val model = UIDevice.currentDevice.model
        return if (model.contains("iPad", ignoreCase = true)) "TABLET" else "ANDROID_MOBILE"
    }
}
