package me.meenagopal24.kmovie.domain.store.models

import kotlinx.serialization.Serializable

@Serializable
data class UserSession(
    val userId: String = "",
    val accessToken: String = "",
    val refreshToken: String = "",
    val username: String = ""
)
