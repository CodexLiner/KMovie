package me.meenagopal24.kmovie.common.utils.device

expect object DeviceManager {
    fun getDeviceId(): String
    fun getDeviceName(): String
    fun getDeviceType(): String
}
