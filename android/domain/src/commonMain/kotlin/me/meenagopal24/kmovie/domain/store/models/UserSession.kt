package me.meenagopal24.kmovie.domain.store.models

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class UserInfo(
    val id: String = "",
    val email: String = "",
    @SerialName("fullName")
    val fullName: String? = null,
    @SerialName("full_name")
    val fullNameSnakeCase: String? = null,
    @SerialName("avatar_url")
    val avatarUrl: String? = null,
    val status: String? = null,
    @SerialName("isPremium")
    val isPremium: Boolean? = null,
    @SerialName("is_premium")
    val isPremiumSnakeCase: Boolean? = null,
    @SerialName("max_concurrent_streams")
    val maxConcurrentStreams: Int? = null,
    @SerialName("created_at")
    val createdAt: String? = null
) {
    val name: String
        get() = fullName ?: fullNameSnakeCase ?: ""

    val premium: Boolean
        get() = isPremium ?: isPremiumSnakeCase ?: false
}

@Serializable
data class UserSession(
    val accessToken: String = "",
    val refreshToken: String = "",
    val user: UserInfo? = null,
    val userId: String = user?.id ?: "",
    val username: String = user?.name ?: ""
)
