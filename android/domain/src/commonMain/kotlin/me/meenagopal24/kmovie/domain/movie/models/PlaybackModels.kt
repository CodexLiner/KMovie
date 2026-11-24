package me.meenagopal24.kmovie.domain.movie.models

import kotlinx.serialization.Serializable

@Serializable
data class CreatePlaybackSessionRequest(
    val movieId: String,
    val deviceId: String = "android_tv_living_room", //todo change it
)

@Serializable
data class PlaybackSessionData(
    val sessionToken: String = "",
    val movieId: String = "",
    val title: String = "",
    val streamUrl: String = "",
    val expiresAt: String = "",
    val resumePositionSeconds: Long = 0
) {
    fun fullStreamUrl(baseUrl: String): String {
        if (streamUrl.startsWith("http://") || streamUrl.startsWith("https://")) return streamUrl
        val cleanBase = baseUrl.removeSuffix("/")
        val cleanPath = streamUrl.removePrefix("/")
        return if (cleanPath.startsWith("api/v1/") && cleanBase.endsWith("/api/v1")) {
            val rootUrl = cleanBase.removeSuffix("/api/v1")
            "$rootUrl/$cleanPath"
        } else {
            "$cleanBase/$cleanPath"
        }
    }
}

@Serializable
data class PlaybackHeartbeatRequest(
    val sessionToken: String,
    val currentPositionSeconds: Long,
    val durationDeltaSeconds: Long
)
