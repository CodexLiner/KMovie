package me.meenagopal24.kmovie.domain.movie.models

import kotlinx.serialization.Serializable

@Serializable
data class AdConfigData(
    val enabled: Boolean = false,
    val provider: String = "GOOGLE_IMA_VMAP",
    val adTagUrl: String? = null,
    val preRollEnabled: Boolean = false,
    val midRollEnabled: Boolean = false,
    val postRollEnabled: Boolean = false,
    val midRollIntervalSeconds: Int = 600,
    val skipOffsetSeconds: Int = 5
)

@Serializable
data class CreatePlaybackSessionRequest(
    val movieId: String,
    val episodeId: String? = null,
    val deviceId: String
)

@Serializable
data class PlaybackSessionData(
    val sessionToken: String = "",
    val movieId: String = "",
    val episodeId: String? = null,
    val episodeTitle: String? = null,
    val contentType: String? = null,
    val title: String = "",
    val streamUrl: String = "",
    val adTagUrl: String? = null,
    val adConfig: AdConfigData? = null,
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

@Serializable
data class PlaybackStopRequest(
    val sessionToken: String
)
