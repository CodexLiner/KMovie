package me.meenagopal24.kmovie.domain.auth.models

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import me.meenagopal24.kmovie.common.utils.device.DeviceManager
import me.meenagopal24.kmovie.domain.store.models.UserInfo

@Serializable
data class LoginRequest(
    val email: String = "",
    val password: String = "",
    val deviceId: String = DeviceManager.getDeviceId(),
    val deviceName: String = DeviceManager.getDeviceName(),
    val deviceType: String = DeviceManager.getDeviceType()
)

@Serializable
data class GoogleSignInRequest(
    val idToken: String,
    val deviceId: String = DeviceManager.getDeviceId(),
    val deviceName: String = DeviceManager.getDeviceName(),
    val deviceType: String = DeviceManager.getDeviceType()
)

@Serializable
data class LoginData(
    val accessToken: String = "",
    val refreshToken: String = "",
    val user: UserInfo? = null
)

@Serializable
data class ProfileData(
    val id: String = "",
    val email: String = "",
    @SerialName("full_name") val fullName: String = "",
    @SerialName("avatar_url") val avatarUrl: String? = null,
    val status: String = "ACTIVE",
    @SerialName("is_premium") val isPremium: Boolean = false,
    @SerialName("max_concurrent_streams") val maxConcurrentStreams: Int = 2,
    @SerialName("created_at") val createdAt: String? = null
)

@Serializable
data class RefreshTokenRequest(
    val refreshToken: String,
    val deviceId: String
)

@Serializable
data class RefreshTokenData(
    val accessToken: String = "",
    val refreshToken: String = ""
)

@Serializable
data class RegisterRequest(
    val email: String,
    val password: String,
    val fullName: String,
    val deviceId: String = DeviceManager.getDeviceId(),
    val deviceName: String = DeviceManager.getDeviceName(),
    val deviceType: String = DeviceManager.getDeviceType()
)

@Serializable
data class UpdateProfileRequest(
    val fullName: String? = null,
    val avatarUrl: String? = null
)

@Serializable
data class DeviceInfo(
    val id: String = "",
    @SerialName("device_id") val deviceId: String = "",
    @SerialName("device_name") val deviceName: String = "",
    @SerialName("device_type") val deviceType: String = "",
    @SerialName("last_active_at") val lastActiveAt: String? = null,
    @SerialName("created_at") val createdAt: String? = null
)
